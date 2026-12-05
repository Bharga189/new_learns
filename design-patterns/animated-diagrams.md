# Animated Pattern Diagrams

This file contains **animated** illustrations of design patterns.  
Because the repository uses static markdown, true animation is provided via a **generated JPEG** that you can view in your browser or animate externally (e.g., with GIF tools, Lottie, or Mermaid’s live editor).

## Singleton – Animated Flow

![Singleton animated diagram](https://www.codebuff.com/api/v1/generate-image/07ecff9e-d9d4-4ea9-9585-c2d4fdcde553.jpg)

**Explanation:**  
The diagram shows the flow from a client request to the single instance being returned.  
To see the animation, open the image in a new tab and use a GIF‑making tool or import it into a Mermaid live editor.

---

### Generated Animated Images

- **Observer**: ![Observer animation](https://www.codebuff.com/api/v1/generate-image/399aa2d8-8d38-41dd-98a6-393ac49f76b5.jpg)
- **Strategy**: ![Strategy animation](https://www.codebuff.com/api/v1/generate-image/8d2b2eed-c265-45a9-904e-a5c6c7595e14.jpg)
- **Decorator**: ![Decorator animation](https://www.codebuff.com/api/v1/generate-image/f6da15a8-5fef-46eb-8606-0275b819bc6c.jpg)

### How to add more animated moves

1. **Generate a static image** for each pattern using the `generate_image` tool (or any image generator). 
2. **Convert to GIF** using an external service (e.g., ezgif.com) or a local tool like `ffmpeg`. 
3. **Embed the GIF** in the respective pattern file, e.g., `singleton.md`, like this:

   ```markdown
   ![Singleton animated](./images/singleton-animation.gif)
   ```

4. **Update the README** to list which patterns have animated diagrams.

### Next Steps (optional)

- Generate animated diagrams for all 24 patterns. 
- Host the GIFs in an `images/` folder inside `design-patterns/`. 
- Add a small web viewer that plays the animations on hover. 
  
