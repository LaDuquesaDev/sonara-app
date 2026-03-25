import React from 'react';
import { View, Platform } from 'react-native';

interface YouTubeWebPlayerProps {
  videoId: string;
  height: number;
}

export const YouTubeWebPlayer: React.FC<YouTubeWebPlayerProps> = ({ videoId, height }) => {
  if (Platform.OS !== 'web') {
    return null;
  }

  // Use dangerouslySetInnerHTML for web iframe
  return (
    <div
      style={{
        width: '100%',
        height: height,
        overflow: 'hidden',
        borderRadius: 16,
      }}
      dangerouslySetInnerHTML={{
        __html: `
          <iframe
            src="https://www.youtube.com/embed/${videoId}?enablejsapi=1&controls=1&modestbranding=1&rel=0"
            style="width: 100%; height: 100%; border: none;"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        `,
      }}
    />
  );
};
