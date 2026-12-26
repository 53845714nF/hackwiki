---
title: "Dogbolt: The Decompiler Explorer 🐕"
date: 2026-12-26T12:30:00+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/dogbolt.jpg"
summary: "Upload a binary and have a dozen decompilers tear it apart at once. Dogbolt is to reverse engineering what Godbolt is to compilers, just the other way around."
showInMenu: false
tags: ["Hacking", "CTF"]
---

If you've ever faced a reversing challenge at a CTF, you know the feeling: you throw the binary into your favorite decompiler, get back some C-ish pseudocode, and it looks... well, semi-readable at best.
Sometimes a loop is missing, sometimes a `switch` statement is an untangleable knot, and sometimes you wonder whether another tool might have done a cleaner job.

That's exactly where [**Dogbolt**](https://dogbolt.org/), the *Decompiler Explorer*, comes in.

## What does Dogbolt do?

You upload a binary (up to 2 MB), and Dogbolt runs it through **a whole arsenal of decompilers at once**, showing the results side by side.
Among them:

- **Ghidra** (the classic from the NSA)
- **Hex-Rays** (the commercial heavyweight from IDA)
- **Binary Ninja**
- **angr**
- **RetDec**, **dewolf**, **Boomerang**, **Reko**, **Snowman**, and several more

The neat part: every decompiler has its strengths and weaknesses. What Ghidra turns into mush might look crystal clear in Hex-Rays, and vice versa.
Instead of installing several tools locally and feeding the binary through each one by hand, you get all the variants at a glance and can pick the most readable one.

If you don't have a binary at hand, there are a few samples to try right away, including explicit CTF challenges.

## Godbolt backwards

The name is an inside joke, and a really good one. There's [**Godbolt**](https://godbolt.org/), the *Compiler Explorer* by Matt Godbolt.
There you write source code and see live what assembly the compiler produces from it. An indispensable tool for understanding what the compiler does with your code.

Dogbolt flips that around:

- **Godbolt**: source code in → assembly out (*compile*)
- **Dogbolt**: binary in → source code out (*decompile*)

And because the project wanted to carry that reversal right in its name, they simply wrote the **"god" in "godbolt" backwards: "dog"**. 🐕
The Compiler Explorer becomes the Decompiler Explorer. Wonderful.

## Why it's so useful for CTFs

In reversing and pwn challenges every minute often counts, and the fastest route to understanding a function is rarely the first decompiler you try.
Dogbolt takes the tedium out of comparing several tools:

- You immediately see which decompiler reconstructs the target function most cleanly.
- Differences between the outputs help you spot misinterpretations (if three tools agree and one disagrees, you usually know who to trust).
- You save yourself the local installation of tools you might only rarely need.

{{< notificationBlue >}}
A note on privacy: according to Dogbolt, uploaded binaries are retained. So don't upload anything confidential or that isn't allowed to be public. For CTF challenges and your own test binaries this is perfectly fine, but for the top-secret company binary, not so much.
{{< /notificationBlue >}}

## Conclusion

Godbolt and Dogbolt are, to me, two of the coolest sites on the web when it comes to the inner workings of programs.
One shows how code becomes machine, the other how to turn machine back into code.
For the next reversing challenge, Dogbolt definitely belongs in your bookmarks.

And honestly: you've just got to love a project that builds its name from "god" spelled backwards. 🐾
