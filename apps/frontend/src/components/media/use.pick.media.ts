'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useUppyUploader } from '@gitroom/frontend/components/media/new.uploader';

const TYPES = {
  image: 'image/*',
  'image-static': 'image/jpeg,image/png',
  video: 'video/mp4',
  all: 'image/*,video/mp4',
};
const MAX_UPLOAD_SIZE = 1024 * 1024 * 1024; // 1 GB

export interface PickedMedia {
  id: string;
  path: string;
}

// Opens the files of the device and uploads what was chosen. There is no
// library: the server only keeps a copy until the post is out.
export const usePickMedia = (props: {
  type?: keyof typeof TYPES;
  multiple?: boolean;
  onPick: (media: PickedMedia[]) => void;
}) => {
  const { type = 'all', multiple } = props;
  const t = useT();
  const toaster = useToaster();
  // the percent of the upload, undefined when nothing uploads
  const [progress, setProgress] = useState<number>();
  // the uploader is made once, the post changes while a file uploads
  const onPick = useRef(props.onPick);
  onPick.current = props.onPick;

  const uppy = useUppyUploader({
    allowedFileTypes: TYPES[type],
    onUploadSuccess: (result: any) => {
      if (result?.length) {
        onPick.current(result);
      }
    },
    onStart: () => setProgress(0),
    onEnd: () => setProgress(undefined),
  });

  useEffect(() => {
    const show = (percent: number) =>
      setProgress((now) => (now === undefined ? now : Math.round(percent)));
    uppy.on('progress', show);
    return () => {
      uppy.off('progress', show);
    };
  }, [uppy]);

  const pick = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = TYPES[type];
    input.multiple = !!multiple;
    input.hidden = true;
    input.dataset.pickMedia = type;
    input.addEventListener('cancel', () => input.remove());
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      input.remove();
      if (files.reduce((all, p) => all + p.size, 0) > MAX_UPLOAD_SIZE) {
        toaster.show(
          t(
            'upload_size_limit_exceeded',
            'Upload size limit exceeded. Maximum 1 GB per upload session.'
          ),
          'warning'
        );
        return;
      }
      for (const file of files) {
        try {
          uppy.addFile(file);
        } catch (err) {
          // the same file is already uploading
        }
      }
    });
    // Safari only opens an input that is in the page
    document.body.appendChild(input);
    input.click();
  }, [uppy, type, multiple, toaster, t]);

  return { pick, progress, uploading: progress !== undefined };
};
