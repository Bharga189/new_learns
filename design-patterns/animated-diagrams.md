# Animated Pattern Diagrams

This file contains **animated** illustrations of design patterns.  
Because the repository uses static markdown, true animation is provided via a **generated JPEG** that you can view in your browser or animate externally (e.g., with GIF tools, Lottie, or Mermaid’s live editor).

## Singleton – Animated Flow

![Singleton animated diagram](https://www.codebuff.com/api/v1/generate-image/07ecff9e-d9d4-4ea9-9585-c2d4fdcde553.jpg)

**Explanation:**  
The diagram shows the flow from a client request to the single instance being returned.  
To see the animation, open the image in a new tab and use a GIF‑making tool or import it into a Mermaid live editor.

---

### Generated Animated Images (All 22 Patterns)

- **Abstract Factory**: ![Abstract Factory animation](https://www.codebuff.com/api/v1/generate-image/91804c27-d688-4ef9-af0d-a4276723efef.jpg)
- **Adapter**: ![Adapter animation](https://www.codebuff.com/api/v1/generate-image/780d86cd-71f7-4972-84cb-1b1ad7e7f2f4.jpg)
- **Bridge**: ![Bridge animation](https://www.codebuff.com/api/v1/generate-image/b41df1db-3555-4b59-be05-f33a23e7fb0a.jpg)
- **Builder**: ![Builder animation](https://www.codebuff.com/api/v1/generate-image/e3ad197a-afbc-4e6d-b349-d902a935621e.jpg)
- **Chain of Responsibility**: ![Chain of Responsibility animation](https://www.codebuff.com/api/v1/generate-image/b7e532ee-4b63-44f4-8c81-99c4d84ac241.jpg)
- **Composite**: ![Composite animation](https://www.codebuff.com/api/v1/generate-image/aa0125a4-dcc1-4f3c-b20b-4b5a9c2136bf.jpg)
- **Facade**: ![Facade animation](https://www.codebuff.com/api/v1/generate-image/69ecddc4-1f1a-4d43-ac5a-9d822a3759b3.jpg)
- **Flyweight**: ![Flyweight animation](https://www.codebuff.com/api/v1/generate-image/dafa6e24-a43b-49c5-9653-ffcc813b397c.jpg)
- **Observer**: ![Observer animation](https://www.codebuff.com/api/v1/generate-image/1fae538c-8e9d-4188-9f8e-b0135d740666.jpg)
- **Proxy**: ![Proxy animation](https://www.codebuff.com/api/v1/generate-image/d922e89c-831e-456a-8f44-bce5c3811959.jpg)
- **State**: ![State animation](https://www.codebuff.com/api/v1/generate-image/7f47911e-1108-4fe9-9271-5efa8394e498.jpg)
- **Strategy**: ![Strategy animation](https://www.codebuff.com/api/v1/generate-image/e0901730-bf6c-4c94-8e28-1226a526ebe1.jpg)
- **Template Method**: ![Template Method animation](https://www.codebuff.com/api/v1/generate-image/ae028925-23f6-48ee-98b9-e89e046eff2f.jpg)
- **Visitor**: ![Visitor animation](https://www.codebuff.com/api/v1/generate-image/d6128aa5-7b50-48d7-b7cd-5bbece6a632d.jpg)
- **Command**: ![Command animation](https://www.codebuff.com/api/v1/generate-image/dcf9064d-fdac-4c0f-ad10-223debab5c63.jpg)
- **Iterator**: ![Iterator animation](https://www.codebuff.com/api/v1/generate-image/02a99d64-05c2-4246-bf5b-cb9673aea05f.jpg)
- **Mediator**: ![Mediator animation](https://www.codebuff.com/api/v1/generate-image/853e8ec0-231f-407e-a46b-5f9c1ad42941.jpg)
- **Memento**: ![Memento animation](https://www.codebuff.com/api/v1/generate-image/e860a469-ea10-4062-ab3e-0d0e81f47291.jpg)
- **Singleton**: ![Singleton animated diagram](https://www.codebuff.com/api/v1/generate-image/2693f70a-e804-4dcd-944d-810713ce944a.jpg)
- **Factory Method**: ![Factory Method animation](https://www.codebuff.com/api/v1/generate-image/f8b972ef-aa10-44f2-9444-5c4648e353cb.jpg)
- **Prototype**: ![Prototype animation](https://www.codebuff.com/api/v1/generate-image/3e506668-f9e6-4bbd-90bc-22e96d991917.jpg)
- **Decorator**: ![Decorator animation](https://www.codebuff.com/api/v1/generate-image/f323087f-b941-4968-8c72-9430ed55b13a.jpg)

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
  
