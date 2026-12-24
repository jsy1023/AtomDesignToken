# Templates

Templates are the third layer of the SSOT chain: **token → component → template**.
A template is a composition tree in `templates/*.template.json` that may only
reference registered component ids, props, variant/type values, slots, and
token ids from `atom.manifest.json`. Validation runs with:

```bash
npx atomsystem manifest --check
```

Unknown components, props, variants, slots, or token references fail the
check, so examples cannot silently drift from the component registry. Each
template `id` must be unique across `templates/*.template.json`: copying a
template file to customize it requires changing its `id`, otherwise the
duplicate fails the check instead of silently shadowing the original. The
same format is the input for the Figma composition plan (see
`docs/composition-plan.md`), so a validated template can be assembled in
Figma from synced components.

## Shipped examples

| Template | Screen | Components used |
| --- | --- | --- |
| `templates/dashboard.template.json` | Dashboard card | container, card, badge, input, button |
| `templates/mobile-list.template.json` | Mobile list with filter tabs | container, tabs, card, avatar, badge, progress, separator, button (floating-action), bottom-nav |
| `templates/mobile-detail-form.template.json` | Mobile detail/form with action sheet | container, card, input, select, textarea, switch, checkbox, sheet (bottom-action), button, bottom-nav |
| `templates/login.template.json` | Login card | container, card, badge, input, checkbox, button, separator |
| `templates/settings.template.json` | Settings with tabs and toggles | container, breadcrumb, tabs, card, avatar, input, select, textarea, switch, checkbox, alert, button |
| `templates/list-detail.template.json` | List + detail with pagination | container, breadcrumb, input, tabs, card, avatar, badge, progress, rating, stepper, pagination, button |

## Rules

- Children may only nest under components with a registered `default` slot
  (e.g. container, card, sheet, tabs); leaf components take text via
  `props.children`.
- Layout spacing and backgrounds use token fields (`gapToken`,
  `paddingToken`, `backgroundToken`), never raw values like `16px` or hex.
- `tokenRefs` lists the tokens a node binds to, using CSS variable ids
  (e.g. `--atom-color-primary`).

See `docs/template-gallery.md` for the generated gallery (plan, React code, and Figma sync readiness per template).
