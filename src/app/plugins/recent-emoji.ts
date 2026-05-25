import type { MatrixClient } from '$types/matrix-sdk';

import { getAccountData } from '$utils/room';
import type { IEmoji } from './emoji';
import { ImageUsage, type ImagePack, type PackImageReader } from './custom-emoji';
import { emojis } from './emoji';
import { CustomAccountDataEvent } from '$types/matrix/accountData';

type EmojiContent = string;
type EmojiUsageCount = number;

export type RecentEmojiContent = {
  recent_emoji?: [EmojiContent, EmojiUsageCount][];
};

export const getRecentEmojis = (
  mx: MatrixClient,
  imagePacks: ImagePack[],
  limit?: number
): (IEmoji | PackImageReader)[] => {
  const recentEmojiEvent = getAccountData(mx, CustomAccountDataEvent.ElementRecentEmoji);
  const recentEmoji = recentEmojiEvent?.getContent<RecentEmojiContent>().recent_emoji;
  if (!Array.isArray(recentEmoji)) return [];

  return recentEmoji
    .toSorted((e1, e2) => e2[1] - e1[1])
    .reduce<(IEmoji | PackImageReader)[]>((list, [content]) => {
      const emoji = emojis.find((e) => e.unicode === content);
      if (emoji) list.push(emoji);

      imagePacks.forEach((imagePack: ImagePack) => {
        imagePack.getImages(ImageUsage.Emoticon).forEach((packImageReader: PackImageReader) => {
          if (packImageReader.url === content) {
            list.push(packImageReader);
          }
        });
      });
      return list.slice(0, limit);
    }, []);
};

export function addRecentEmoji(mx: MatrixClient, content: string) {
  const recentEmojiEvent = getAccountData(mx, CustomAccountDataEvent.ElementRecentEmoji);
  const recentEmojiContent = recentEmojiEvent?.getContent<RecentEmojiContent>();
  const recentEmoji =
    recentEmojiContent && Array.isArray(recentEmojiContent.recent_emoji)
      ? structuredClone(recentEmojiContent.recent_emoji)
      : [];

  const emojiIndex = recentEmoji.findIndex(([c]) => c === content);
  let entry: [EmojiContent, EmojiUsageCount];
  if (emojiIndex < 0) {
    entry = [content, 1];
  } else {
    const spliced = recentEmoji.splice(emojiIndex, 1);
    entry = spliced[0] ?? [content, 1];
    entry[1] += 1;
  }
  recentEmoji.unshift(entry);
  mx.setAccountData(CustomAccountDataEvent.ElementRecentEmoji, {
    recent_emoji: recentEmoji.slice(0, 100),
  });
}
