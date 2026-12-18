import { describe, expect, it } from "vitest";
import { articles, nextArticle, readingTimeLabel, searchArticles } from "@/data/articles";

const slugs = (q: string, topic?: Parameters<typeof searchArticles>[2]) =>
  searchArticles(articles, q, topic).map((a) => a.slug);

describe("searchArticles", () => {
  it("returns everything for an empty search and narrows by topic", () => {
    expect(slugs("  ")).toHaveLength(articles.length);
    expect(slugs("", "checkups")).toEqual(["sample-checkups-follow-up"]);
  });
  it("ignores Arabic letter variants, diacritics and case", () => {
    expect(slugs("صحه المراه")).toContain("sample-womens-health");
    expect(slugs("CERVICAL")).toEqual(["sample-cervical-cancer-awareness"]);
  });
  it("needs every word to match", () => {
    expect(slugs("cervical pregnancy")).toEqual([]);
  });
});

describe("reading helpers", () => {
  const withWords = (n: number) => ({
    ...articles[0]!,
    body: { ar: [Array(n).fill("كلمة").join(" ")], en: [Array(n).fill("word").join(" ")] },
  });
  it("labels reading time in both languages", () => {
    expect(readingTimeLabel(withWords(10), "ar")).toBe("قراءة دقيقة");
    expect(readingTimeLabel(withWords(360), "ar")).toBe("قراءة دقيقتين");
    expect(readingTimeLabel(withWords(900), "ar")).toBe("قراءة 5 دقائق");
    expect(readingTimeLabel(withWords(900), "en")).toBe("5 min read");
  });
  it("goes round to the first article after the last", () => {
    expect(nextArticle(articles.at(-1)!)?.slug).toBe(articles[0]!.slug);
  });
});
