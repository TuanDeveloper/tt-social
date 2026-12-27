'use client';

import { FC, useEffect, useState } from 'react';
export const VideoFrame: FC<{
  url: string;
  autoplay?: boolean;
}> = (props) => {
  const { url } = props;
  // the video is deleted after posting, its cover stays next to it
  const [removed, setRemoved] = useState(false);
  useEffect(() => setRemoved(false), [url]);
  if (removed) {
    return (
      <img
        className="w-full h-full object-cover rounded-[4px]"
        src={`${url}.jpg`}
        alt=""
      />
    );
  }
  return (
    <video
      className="w-full h-full object-cover rounded-[4px]"
      src={url + '#t=0.1'}
      preload="metadata"
      onError={() => setRemoved(true)}
      autoPlay={!!props?.autoplay}
    />
  );
};
