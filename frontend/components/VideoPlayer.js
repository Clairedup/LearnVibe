import React from 'react';

export default function VideoPlayer({ src, poster }){
  return (
    <video controls width="640" poster={poster}>
      <source src={src} type="video/mp4" />
      Your browser does not support the video tag.
    </video>
  );
}
