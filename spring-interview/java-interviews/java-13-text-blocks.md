# Java 13: Text Blocks (Multiline String Literals)

## Overview
**Text Blocks**, introduced as a preview in Java 13 and standardized in Java 15, provide a convenient way to express multi‑line string literals without escaping every newline. They are especially useful for HTML, JSON, SQL, or any content that spans several lines, eliminating the need for `\n`, `\t`, and raw quote handling.

## Key Concepts
- **Delimiters**: opening triple quotes `"""` followed by an optional line terminator, and closing triple quotes `"""`.
- **Indentation**: the first line after the opening `"""` must start at column 0; subsequent lines’ leading whitespace is determined by the **dedent** algorithm (the compiler strips the common leading whitespace shared by all content lines).
- **Raw string**: no escape processing occurs for most characters; only `$` and `\"` inside `${}` or `\"` are processed if you use `$` interpolation (not in standard text blocks, but for completeness).
- **Variable interpolation** (`$`): Since Java 15, you can embed `$` followed by a valid identifier to insert variable values, e.g., `var name = "Alice"; """Hello, $name!"""`. This is optional and resembles f‑strings.

## Code Example – Basic multiline string

```java
public class TextBlockDemo {
    public static void main(String[] args) {
        String html = """
                <html>
                    <body>
                        <p>Hello, World!</p>
                    </body>
                </html>
                """;

        System.out.println(html);
        /* Output:
           <html>
               <body>
                   <p>Hello, World!</p>
               </body>
               </html>
        */
    }
}
```

## Code Example – Indentation control (dedent)

```java
public class IndentDemo {
    public static void main(String[] args) {
        String json = """
                {
                    "name": "Alice",
                    "age": 30,
                    "city": "Wonderland"
                }
                """;

        System.out.println(json);
        /* Output preserves the four‑space indentation of the content,
           but the compiler removes the common leading whitespace (here, 8 spaces)
           so the resulting string has no extra leading spaces.
        */
    }
}
```

In the example above, the opening `"""` is followed by a newline; the content lines start with eight spaces (four for the method body + four for the block). The compiler trims the **minimum** leading whitespace across all content lines, resulting in a string that starts at column 0 after the opening delimiter.

## Code Example – Variable interpolation (Java 15+)

```java
public class InterpolationDemo {
    public static void main(String[] args) {
        String name = "Bob";
        String template = """
                Dear $name,
                welcome to the Java text block feature.
                """;

        System.out.println(template);
        /* Output:
           Dear Bob,
           welcome to the Java text block feature.
        */
    }
}
```

*Note*: Interpolation only works when the text block appears as a **variable initializer** or **method argument**; it is not available inside `switch` case strings or regular `String` concatenation.

## Code Example – SQL query with text block

```java
public class SqlDemo {
    public static void main(String[] args) {
        String sql = """
                SELECT u.id, u.name, COUNT(o.order_id) AS order_count
                FROM users u
                LEFT JOIN orders o ON u.id = o.user_id
                WHERE u.active = true
                GROUP BY u.id, u.name
                ORDER BY order_count DESC
                """;

        System.out.println(sql);
        /* The block makes the SQL readable and avoids string concatenation.
           No need to escape newlines or quotes inside the SQL.
        */
    }
}
```

## Explanation
- **`"""` opening** starts the block; the closing `"""` must be on its own line (or followed only by whitespace).
- The **dedent algorithm**: the compiler finds the smallest number of leading whitespace characters common to all content lines and removes that amount from each line. This allows you to indent the block in source code for readability without affecting the resulting string.
- **No escape sequences** are processed except for the `$` interpolation (Java 15+). If you need a literal double‑quote inside the block, you can use `\"` or place the quote at the start of a line (the block will treat it as part of the content).
- Text blocks **always produce a `String`**; they cannot be used to define `final` constants without a type, but you can assign them to `String`, `StringBuilder`, etc.

## Related Tips
- Use text blocks for **JSON**, **HTML**, **SQL**, **JS**, or any configuration that is multiline.
- When the block is embedded in an IDE that supports syntax highlighting, the content is displayed as plain text; you may still want to add comments or raw string markers for IDE assistance.
- If you need to preserve leading/trailing whitespace exactly, be mindful of the dedent algorithm; you can force a specific layout by adjusting indentation.
- Text blocks simplify **unit‑test data** (expected strings) and **property files** without the verbosity of `\\n` escaping.

---
*File: `java-13-text-blocks.md`*