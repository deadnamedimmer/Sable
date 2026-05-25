import { useEffect, useState } from 'react';
import type { MatrixClient, MatrixEvent } from '$types/matrix-sdk';
import { ClientEvent } from '$types/matrix-sdk';

import { getRecentEmojis } from '$plugins/recent-emoji';
import type { IEmoji } from '$plugins/emoji';
import type { ImagePack, PackImageReader } from '$plugins/custom-emoji';
import { CustomAccountDataEvent } from '$types/matrix/accountData';

export const useRecentEmoji = (
  mx: MatrixClient,
  imagePacks: ImagePack[],
  limit?: number
): (IEmoji | PackImageReader)[] => {
  const [recentEmoji, setRecentEmoji] = useState(() => getRecentEmojis(mx, imagePacks, limit));

  useEffect(() => {
    const handleAccountData = (event: MatrixEvent) => {
      if (event.getType() !== (CustomAccountDataEvent.ElementRecentEmoji as string)) return;
      setRecentEmoji(getRecentEmojis(mx, imagePacks, limit));
    };

    mx.on(ClientEvent.AccountData, handleAccountData);
    return () => {
      mx.removeListener(ClientEvent.AccountData, handleAccountData);
    };
  }, [mx, imagePacks, limit]);

  return recentEmoji;
};
