'use client';

import { FC, useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
export const VideoOrImage: FC<{
  src: string;
  autoplay: boolean;
  isContain?: boolean;
  imageClassName?: string;
  videoClassName?: string;
}> = (props) => {
  const { src, autoplay, isContain, imageClassName, videoClassName } = props;
  // the video is deleted after posting, its cover stays next to it
  const [removed, setRemoved] = useState(false);
  useEffect(() => setRemoved(false), [src]);
  if (hasExtension(src, 'mp4') && !removed) {
    return (
      <video
        src={src}
        onError={() => setRemoved(true)}
        autoPlay={autoplay}
        className={clsx('w-full h-full', videoClassName)}
        muted={true}
        loop={true}
      />
    );
  }
  return (
    <img
      className={clsx(
        isContain ? 'object-contain' : 'object-cover',
        'w-full h-full',
        imageClassName
      )}
      src={removed ? `${src}.jpg` : src}
    />
  );
};
