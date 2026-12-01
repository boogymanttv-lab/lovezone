import type { BlogSeed } from "./blog/types";
import { part1 } from "./blog/part1";
import { part2 } from "./blog/part2";
import { part3 } from "./blog/part3";
import { part4 } from "./blog/part4";

export type { BlogSeed };
export const blogSeed: BlogSeed[] = [...part1, ...part2, ...part3, ...part4];
