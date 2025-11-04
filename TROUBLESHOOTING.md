
---

## Root Cause: Global CSS Dark Mode

### The Problem
The default Vite template includes a dark mode color scheme in `src/style.css`:

```css
:root {
  color: rgba(255, 255, 255, 0.87);  /* White text for dark mode */
  background-color: #242424;
}
```

This makes ALL text white by default. The checkbox label inherits this white color, making it invisible against the white background of the filter controls.

### Quick Fix

**Option 1**: Add explicit color to TeamList label (recommended)

Edit `src/components/TeamList.vue` and update the `.filter-controls label` style:

```vue
.filter-controls label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  cursor: pointer;
  user-select: none;
  color: #111;  /* ← Add this to override global white text */
}
```

**Option 2**: Override global styles in style.css

Edit `src/style.css` and change the root color to dark:

```css
:root {
  /* ... other properties ... */
  color: #213547;  /* Dark text instead of white */
  background-color: #ffffff;  /* White background */
}
```

Then remove or comment out the `@media (prefers-color-scheme: light)` block.

**Option 3**: Remove global #app constraints

Edit `src/style.css` and modify the `#app` rule:

```css
#app {
  /* Remove or comment out these lines: */
  /* max-width: 1280px; */
  /* margin: 0 auto; */
  /* padding: 2rem; */
  /* text-align: center; */
}
```

This gives your components full control over their layout and styling.
