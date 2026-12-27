import { AgentToolInterface } from '@gitroom/nestjs-libraries/chat/agent.tool.interface';
import { createTool } from '@mastra/core/tools';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { Injectable } from '@nestjs/common';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { checkAuth } from '@gitroom/nestjs-libraries/chat/auth.context';

// under the 100 MB a request can have behind Cloudflare
const PART_MB = 50;
const TICKET_SECONDS = 3600;

// For assistants that can run commands on the user's computer (Claude Code):
// they get a ready command that sends the file in parts. The ticket in it only
// allows uploads into the caller's own media library, and expires.
@Injectable()
export class UploadLocalFileTool implements AgentToolInterface {
  constructor(private _mediaService: MediaService) {}
  name = 'uploadLocalFileTool';
  mcpOnly = true;

  run() {
    return createTool({
      id: 'uploadLocalFileTool',
      description: `Upload an image or video from any folder of the user's computer into the media library, for assistants that can run shell commands there (for example Claude Code).
Only upload a file the user asked to post or upload. Call this once per file: it returns a bash command (Git Bash on Windows). Put the real path of the file in FILE='...' (on Windows with forward slashes, C:/folder/video.mp4) and run it, with a timeout of several minutes for a big video. Videos up to 1 GB, images up to 10 MB.
The last line it prints is the media as JSON: its "path" is the attachment to use in integrationSchedulePostTool. If the output got lost, call uploadWidgetStatusTool with the returned sessionId.
The command holds a temporary upload ticket (1 hour): don't show it to the user or store it.
An assistant that cannot run commands uses uploadWidgetTool, and a public URL goes to uploadFromUrlTool.`,
      mcp: {
        annotations: {
          title: 'Upload File From Computer',
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      inputSchema: z.object({
        fileName: z
          .string()
          .min(1)
          .max(200)
          .describe('The name of the file with its extension, without folders'),
      }),
      outputSchema: z.object({
        sessionId: z.string().optional(),
        command: z.string().optional(),
        error: z.string().optional(),
      }),
      execute: async (inputData, context) => {
        checkAuth(inputData, context);
        try {
          const org = JSON.parse(
            (context?.requestContext as any)?.get('organization') as string
          );
          const sessionId = await this._mediaService.createUploadSession(
            org.id
          );
          const query = new URLSearchParams({
            ticket: await this._mediaService.createUploadTicket(
              org.id,
              sessionId,
              TICKET_SECONDS
            ),
            id: randomUUID(),
            name: inputData.fileName,
          })
            .toString()
            // the only character left that would end the quotes of the command
            .replace(/'/g, '%27');
          const backend =
            process.env.NEXT_PUBLIC_OVERRIDE_BACKEND_URL ||
            process.env.NEXT_PUBLIC_BACKEND_URL;

          return {
            sessionId,
            command: [
              `FILE='PATH_OF_THE_FILE'`,
              `URL='${backend}/media-widget/upload-chunk?${query}'`,
              `SIZE=$(wc -c < "$FILE" | tr -d ' ')`,
              `[ "\${SIZE:-0}" -gt 0 ] || { echo "File not found or empty: $FILE"; false; } && PART=0 && while [ $((PART * ${PART_MB} * 1048576)) -lt "$SIZE" ]; do`,
              `  dd if="$FILE" bs=1048576 skip=$((PART * ${PART_MB})) count=${PART_MB} 2>/dev/null | curl -sS --fail-with-body --retry 3 -H 'Content-Type: application/octet-stream' --data-binary @- "$URL&offset=$((PART * ${PART_MB} * 1048576))&total=$SIZE" || { echo; echo "Upload failed"; break; }`,
              `  echo; PART=$((PART + 1))`,
              `done`,
            ].join('\n'),
          };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return { error: `Failed to prepare the upload: ${message}` };
        }
      },
    });
  }
}
