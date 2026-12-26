---
title: "CyberChef 🧑‍🍳"
date: 2026-12-26T14:23:43+01:00
draft: false
hideLastModified: true
keepImageRatio: true
summaryImage: "img/cyber_chef.jpg"
summary: "The Swiss Army knife for data. Why CyberChef is useful in almost every CTF and how to use it."
showInMenu: false
tags: ["Hacking", "CTF"]
---

In many CTFs, you eventually run into data that looks "somehow weird":
a long Base64 string, a hex dump, a flag obscured by ROT13 or XOR.
Instead of hunting for a separate tool for every conversion, you reach for [CyberChef](https://gchq.github.io/CyberChef/).

CyberChef is a free web tool made by the British GCHQ that offers dozens of operations for converting, encoding, and analyzing data.
It runs entirely in the browser, so your data never leaves your machine.

{{< notificationBlue >}}
Because everything runs in the browser, you can also download CyberChef and use it offline. Handy when you are inside an isolated CTF environment without internet access.
{{< /notificationBlue >}}

## The Recipe Principle 🍳

The name says it all: in CyberChef, you cook a **recipe**.

- On the left is the **Operations** list with every available building block.
- Into the middle, the **Recipe** area, you drag the operations you want via drag and drop.
- Your input goes into the top right (**Input**), and the result appears instantly at the bottom right (**Output**).

The nice part: you can chain several operations in a row.
The output of one operation is the input of the next.
That way you build a whole processing chain step by step.

## Typical CTF Tasks 🎯

### Encodings

CyberChef's bread and butter:

- **From Base64** / **To Base64**
- **From Hex** / **To Hex**
- **URL Decode** / **URL Encode**
- **From Charcode** (for strings like `72 101 108 108 111`)

You can often recognize Base64 by the `=` at the end and the fact that it only contains letters, digits, `+`, and `/`.

### Classic Ciphers

- **ROT13** and **ROT47**
- **Vigenère Decode**
- **Atbash Cipher**
- **A1Z26** (letter to number)

### XOR

XOR shows up constantly. With **XOR** you try a known key; with **XOR Brute Force** you run through every single-byte key and search the output for the flag format.

### Analysis

When you have no idea what you are looking at, these operations help:

- **Magic**: The single most important trick. Magic automatically guesses how the data is encoded and suggests matching recipes. Often that is enough to reveal the flag.
- **Entropy**: High entropy points to encryption or compression.
- **Detect File Type**: Identifies what kind of file it is from the magic bytes.

## A Small Example 👨‍🏫

Suppose a challenge gives you the following string:

{{< codeWide line-numbers="false" >}}
RkxBR3tjeWJlcmNoZWZfaXNfYXdlc29tZX0=
{{< /codeWide >}}

The `=` at the end and the characters give away Base64.
So you drag **From Base64** into the recipe, paste the string as input, and the output reads:

{{< codeWide line-numbers="false" >}}
FLAG{cyberchef_is_awesome}
{{< /codeWide >}}

If you did not know, the **Magic** operation would have spotted the Base64 encoding right away.

## Tips for CTFs 💡

- Always start with **Magic** when you are stuck.
- Data is often encoded **multiple times**, for example hex first, then Base64. Just keep adding operations until something readable appears.
- With **Find / Replace** or the regular expression in **Magic**, you can search specifically for the flag format (`FLAG{`, `CTF{`).
- The current recipe can be shared as a URL via the link in the top right. Great for the write-up.

## Conclusion

CyberChef does not replace a dedicated reverse engineering tool, but for the many small conversions of everyday CTF life, it is unbeatably fast.
The next time you hit a strange block of data, it is worth a look. 🚩
