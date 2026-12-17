# Snowman Builder

A small website for building the "Do it Yourself Schneearm-Schneemann" from the cut-out sheet (`DIY_Schneemann_Bastelset.pdf`) with the mouse.

Drag the parts (snowball, head, two arms, carrot, two eyes) from the box onto the snow. Drag a part to move it, use the round handle or the mouse wheel to rotate it (hold Shift for fine or 15° steps), and drag it back to the box to remove it. Keyboard: arrow keys move, `R` rotates, `Delete` removes the selected part.

Buttons: show the finished example, build it automatically, save your snowman as a PNG, or start over. The current snowman is kept in the browser between visits.

## Run it

It is a static site with no build step. Open `index.html`, or serve the folder:

```sh
python3 -m http.server 8000
```

then visit http://localhost:8000. It also works as-is on GitHub Pages.

## Assets

Everything in `assets/` comes from the PDF: the snowball and example are its raster images, the arms are its images with their transparency masks, and the head, carrot and eyes are redrawn as SVG from its vector shapes, at the sizes printed on the sheet.
