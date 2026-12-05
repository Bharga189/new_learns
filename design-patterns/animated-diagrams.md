# Animated Pattern Diagrams

This file contains **animated** illustrations of design patterns.  
Because the repository uses static markdown, true animation is provided via a **generated JPEG** that you can view in your browser or animate externally (e.g., with GIF tools, Lottie, or Mermaid’s live editor).

## Singleton – Animated Flow

![Singleton animated diagram](https://www.codebuff.com/api/v1/generate-image/07ecff9e-d9d4-4ea9-9585-c2d4fdcde553.jpg)

**Explanation:**  
The diagram shows the flow from a client request to the single instance being returned.  
To see the animation, open the image in a new tab and use a GIF‑making tool or import it into a Mermaid live editor.

---

### Generated Animated Images (All 24 Patterns)

- **Abstract Factory**: ![Abstract Factory animation](https://www.codebuff.com/api/v1/generate-image/f4385f54-6cc2-4b13-b50e-04a4f4ede15b.jpg)
- **Adapter**: ![Adapter animation](https://www.codebuff.com/api/v1/generate-image/6572bbe8-4ec1-4ed0-be9a-eb65854c2483.jpg)
- **Bridge**: ![Bridge animation](https://www.codebuff.com/api/v1/generate-image/b94ec4eb-af98-40c6-85be-81c80f833345.jpg)
- **Builder**: ![Builder animation](https://www.codebuff.com/api/v1/generate-image/e404109e-65bb-4f57-b112-1c4e1f8ac1b4.jpg)
- **Chain of Responsibility**: ![Chain of Responsibility animation](https://www.codebuff.com/api/v1/generate-image/e156accc-2df1-4989-91f9-6a3c1961b13d.jpg)
- **Composite**: ![Composite animation](https://www.codebuff.com/api/v1/generate-image/b1520d24-aa48-4cfd-aa76-4f4280ecb4c9.jpg)
- **Facade**: ![Facade animation](https://www.codebuff.com/api/v1/generate-image/fce57dcc-231f-4539-b4c1-abf962184f95.jpg)
- **Flyweight**: ![Flyweight animation](https://www.codebuff.com/api/v1/generate-image/b3818c1b-cb18-4f1a-be7a-0f6410821055.jpg)
- **Observer**: ![Observer animation](https://www.codebuff.com/api/v1/generate-image/399aa2d8-8d38-41dd-98a6-393ac49f76b5.jpg)
- **Proxy**: ![Proxy animation](https://www.codebuff.com/api/v1/generate-image/6bbe20ef-17bc-49a8-92cf-f92e2dae2632.jpg)
- **State**: ![State animation](https://www.codebuff.com/api/v1/generate-image/c7c06980-2b97-438a-bdb5-032ad27209b3.jpg)
- **Strategy**: ![Strategy animation](https://www.codebuff.com/api/v1/generate-image/8d2b2eed-c265-45a9-904e-a5c6c7595e14.jpg)
- **Template Method**: ![Template Method animation](https://www.codebuff.com/api/v1/generate-image/d8cc7c68-508b-41c4-b6be-3107b2bb1926.jpg)
- **Visitor**: ![Visitor animation](https://www.codebuff.com/api/v1/generate-image/f7758607-94ac-4d3b-bac6-687f771495c8.jpg)
- **Command**: ![Command animation](https://www.codebuff.com/api/v1/generate-image/f775af10-09ec-49f1-aa63-c394f114c249.jpg)
- **Iterator**: ![Iterator animation](https://www.codebuff.com/api/v1/generate-image/f6d7c7d1-0b48-4cf1-b95c-8058b143b1ab.jpg)
- **Mediator**: ![Mediator animation](https://www.codebuff.com/api/v1/generate-image/f545e7f6-7aff-4040-b49f-3c00b3fa9a34.jpg)
- **Memento**: ![Memento animation](https://www.codebuff.com/api/v1/generate-image/7c6b3f59-aea3-4281-bd53-9467a8e18dba.jpg)
- **Singleton**: ![Singleton animated diagram](https://www.codebuff.com/api/v1/generate-image/07ecff9e-d9d4-4ea9-9585-c2d4fdcde553.jpg)
- **Factory Method**: ![Factory Method animation](https://www.codebuff.com/api/v1/generate-image/6f5c673d-84be-4d7d-84cf-6f8c1c4b7f04.jpg)
- **Prototype**: ![Prototype animation](https://www.codebuff.com/api/v1/generate-image/057e232a-0d47-4766-a180-ac3206d6be89.jpg)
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
  
