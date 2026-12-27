import { BasePlugin } from '@uppy/core';

// under the 100 MB a request can have behind Cloudflare
const PART_SIZE = 50 * 1024 * 1024;
const TRIES = 4;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Sends a file in parts, one after the other. A part that fails is sent again,
// so a short network cut doesn't restart a big video.
export class ChunkUpload extends BasePlugin<any, any, any> {
  constructor(uppy: any, opts: { endpoint: string }) {
    super(uppy, opts);
    this.id = 'ChunkUpload';
    this.type = 'uploader';
  }

  private requests = new Map<string, XMLHttpRequest>();

  install() {
    this.uppy.addUploader(this.upload);
    this.uppy.on('file-removed', this.abort);
  }

  uninstall() {
    this.uppy.removeUploader(this.upload);
    this.uppy.off('file-removed', this.abort);
  }

  private abort = (file: any) => {
    this.requests.get(file.id)?.abort();
  };

  private upload = async (fileIDs: string[]) => {
    const files: any[] = fileIDs
      .map((id) => this.uppy.getFile(id) as any)
      .filter((file) => file && !file.error);
    this.uppy.emit('upload-start', files);
    await Promise.all(files.map((file) => this.send(file)));
  };

  private send = async (file: any) => {
    const id = crypto.randomUUID();
    const total = file.data.size;
    const started = Date.now();
    try {
      let response: any;
      for (let offset = 0; offset < total; offset += PART_SIZE) {
        for (let attempt = 1; ; attempt++) {
          // cancelled
          if (!this.uppy.getFile(file.id)) {
            return;
          }
          try {
            response = await this.part(file, id, offset, total, started);
            break;
          } catch (err: any) {
            if (err.final || attempt === TRIES) {
              throw err;
            }
            await sleep(attempt * 2000);
          }
        }
      }
      if (!response?.path) {
        throw new Error('Upload failed');
      }
      this.uppy.emit('upload-success', this.uppy.getFile(file.id), {
        status: 200,
        body: response,
        uploadURL: response.path,
      });
    } catch (err: any) {
      const current: any = this.uppy.getFile(file.id);
      if (current) {
        this.uppy.emit('upload-error', current, err);
      }
    } finally {
      this.requests.delete(file.id);
    }
  };

  private part = (
    file: any,
    id: string,
    offset: number,
    total: number,
    uploadStarted: number
  ) =>
    new Promise<any>((resolve, reject) => {
      const request = new XMLHttpRequest();
      this.requests.set(file.id, request);
      const query = new URLSearchParams({
        id,
        offset: String(offset),
        total: String(total),
        name: file.name || '',
      });
      request.open('POST', `${this.opts.endpoint}?${query}`);
      request.withCredentials = true;
      request.setRequestHeader('Content-Type', 'application/octet-stream');
      request.upload.onprogress = (event) => {
        const current: any = this.uppy.getFile(file.id);
        if (current) {
          this.uppy.emit('upload-progress', current, {
            uploadStarted,
            bytesUploaded: Math.min(offset + event.loaded, total),
            bytesTotal: total,
          });
        }
      };
      request.onload = () => {
        let body: any;
        try {
          body = JSON.parse(request.responseText);
        } catch (err) {
          // an error page of the proxy
        }
        if (request.status >= 200 && request.status < 300) {
          resolve(body);
          return;
        }
        reject(
          Object.assign(new Error(body?.message || 'Upload failed'), {
            // the server refused the file, sending it again changes nothing
            final: request.status >= 400 && request.status < 500,
          })
        );
      };
      request.onerror = () => reject(new Error('Upload failed'));
      request.onabort = () =>
        reject(Object.assign(new Error('Upload cancelled'), { final: true }));
      request.send(file.data.slice(offset, offset + PART_SIZE));
    });
}
