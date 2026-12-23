# Klavier

A 32-key piano you can play in your browser, with no runtime dependencies.

Open `index.html` in a modern browser, or serve this directory with any static
file server (for example, `python3 -m http.server`).

For GitHub Pages deployment, set the repository's Pages source to **GitHub
Actions**. Pushes to `main` then publish the site automatically; pull requests
to `main` check that the site can be staged without deploying it.

Click or touch the keys, or use the keyboard characters shown on them. Hold
multiple keys to play chords, and use the volume slider to adjust the sound.
On a narrow screen, scroll the keyboard horizontally to reach the other keys.
Sound is generated locally using the Web Audio API.

Choose an example song and speed in the practice controls, then select **Start
practice** to hear the melody and follow the highlighted keys. You can play
along, stop at any time, or change the speed while the song is playing (the
new speed applies from the next note).
