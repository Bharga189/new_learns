# Diagrams

5 diagrams from the course, as static previews. GitHub renders the `.svg` files here; it shows `.html` files as source code and does not render the Mermaid in `.mmd` files, which is why the previews exist. Open a `.html` page (or [`../site.html`](../site.html)) for the animated version, or read the `.mmd` for the diagram as text.

## 01 · One measurement, two signals

![01 · One measurement, two signals](01-mental-model.svg)

A single observation feeds a metric and a span, which leave the process by different routes.

[animated page](01-mental-model.html) · [Mermaid source](01-mental-model.mmd)

## 02 · What one HTTP request produces

![02 · What one HTTP request produces](02-request-lifecycle.svg)

Auto-configuration wraps the request in an observation; metrics and spans are produced at the same points.

[animated page](02-request-lifecycle.html) · [Mermaid source](02-request-lifecycle.mmd)

## 03 · How the pieces relate

![03 · How the pieces relate](03-concept-map.svg)

Actuator exposes; Micrometer records; a bridge turns observations into spans; a transport ships them.

[animated page](03-concept-map.html) · [Mermaid source](03-concept-map.mmd)

## 04 · Choosing an export path

![04 · Choosing an export path](04-decision-tree.svg)

Two questions settle most estates: one pipeline or two, and can you change the build.

[animated page](04-decision-tree.html) · [Mermaid source](04-decision-tree.mmd)

## 05 · Liveness and readiness across a lifecycle

![05 · Liveness and readiness across a lifecycle](05-probe-lifecycle.svg)

The two probes answer different questions and flip at different moments.

[animated page](05-probe-lifecycle.html) · [Mermaid source](05-probe-lifecycle.mmd)
