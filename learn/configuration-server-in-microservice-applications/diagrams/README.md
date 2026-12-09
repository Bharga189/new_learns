# Diagrams

5 diagrams from the course, as static previews. GitHub renders the `.svg` files here; it shows `.html` files as source code and does not render the Mermaid in `.mmd` files, which is why the previews exist. Open a `.html` page (or [`../site.html`](../site.html)) for the animated version, or read the `.mmd` for the diagram as text.

## 01 · A configuration CDN with a local copy

![01 · A configuration CDN with a local copy](01-mental-model.svg)

A single request returns ordered property sources; the Git backend keeps answering from disk when the remote is down.

[animated page](01-mental-model.html) · [Mermaid source](01-mental-model.mmd)

## 02 · Two requests at startup

![02 · Two requests at startup](02-request-lifecycle.svg)

Boot resolves configuration twice so that profiles activated by remote values are honoured.

[animated page](02-request-lifecycle.html) · [Mermaid source](02-request-lifecycle.mmd)

## 03 · One contract, four backends

![03 · One contract, four backends](03-concept-map.svg)

Backends are pluggable; the client contract is not. Decryption happens in the server either way.

[animated page](03-concept-map.html) · [Mermaid source](03-concept-map.mmd)

## 04 · Choosing a configuration plane

![04 · Choosing a configuration plane](04-decision-tree.svg)

Pick the plane by ownership and blast radius: runtime count first, review requirement second.

[animated page](04-decision-tree.html) · [Mermaid source](04-decision-tree.mmd)

## 05 · What happens when Git is down

![05 · What happens when Git is down](05-failure-modes.svg)

Two different failure regimes: before the first clone, and after it.

[animated page](05-failure-modes.html) · [Mermaid source](05-failure-modes.mmd)
