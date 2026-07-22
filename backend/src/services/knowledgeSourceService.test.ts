import { describe, expect, it } from 'vitest';
import {
  UnsupportedKnowledgeUrlError,
  detectKnowledgeSourceType,
} from './knowledgeSourceService';

describe('automatic knowledge source detection', () => {
  it.each([
    ['https://youtu.be/abc123', 'youtube_video'],
    ['https://www.youtube.com/watch?v=abc123', 'youtube_video'],
    ['https://youtube.com/shorts/abc123', 'youtube_video'],
    ['https://youtube.com/live/abc123', 'youtube_video'],
    ['https://youtube.com/embed/abc123', 'youtube_video'],
    ['https://youtube.com/@ketocook', 'youtube_channel'],
    ['https://youtube.com/channel/UC123', 'youtube_channel'],
    ['https://recipes.example.com/', 'website'],
    ['https://recipes.example.com/keto/tofu-bowl', 'article'],
  ])('detects %s as %s', (url, expected) => {
    expect(detectKnowledgeSourceType(url)).toBe(expected);
  });

  it('does not trust lookalike YouTube domains', () => {
    expect(detectKnowledgeSourceType('https://youtube.com.evil.test/watch?v=abc'))
      .toBe('article');
  });

  it('rejects ambiguous YouTube URLs', () => {
    expect(() => detectKnowledgeSourceType('https://youtube.com/feed/subscriptions'))
      .toThrow(UnsupportedKnowledgeUrlError);
  });
});
