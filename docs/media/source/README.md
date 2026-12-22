# Paste demo video

`scene.html` draws every frame of the demo from a time value (`render(t)`), so the video comes out the same each time. To render it again after a UI change:

```sh
cp ../../../website/src/assets/hunch.svg .   # the end card logo
npm i puppeteer-core@23                 # drives Microsoft Edge, already on Windows
node render.mjs "$PWD/scene.html" frames 30
ffmpeg -framerate 30 -i frames/f%04d.png -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart hunch-paste-demo.mp4
ffmpeg -framerate 30 -i frames/f%04d.png -vf "fps=15,scale=1100:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" hunch-paste-demo.gif
```

The MP4 goes to `website/src/assets/video/`, the GIF to `docs/media/` (shown in the main README).
