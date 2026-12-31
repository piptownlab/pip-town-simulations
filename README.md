# Pip Town simulations

The simulation code behind every Pip Town video (youtube.com/@PipTownLab).

Each video asks one question, and the answer comes from a small simulation written for that video. Every number shown or said in a video is read from the `results.json` in its folder. The simulations are seeded, so running them again gives the same numbers.

## Run one

Needs Node.js 18 or newer. No packages to install.

```
cd mean
node sim.mjs
```

That rewrites `results.json`. Other `.mjs` files in a folder are the model itself (`town.mjs`, `world.mjs` and so on) or extra checks made while writing the script.

The `ants` folder is bigger: `node all.mjs` runs the 300 colonies and the tests (several minutes, it uses 4 worker threads), then `node mkres.mjs` writes `results.json`. The model is `colony.mjs`.

## Videos

| Folder | Video |
|---|---|
| `mean` | Why Do Mean People Win? |
| `strong` | Does the Strongest Really Survive? |
| `cheater` | Cheating, or Just Lucky? |
| `brother` | Would You Die for Your Brother? |
| `sick` | How Does One Sick Person Reach a Whole Town? |
| `price` | Who Actually Decides What Things Cost? |
| `rps` | Can You Actually Be Good at Rock Paper Scissors? |
| `luck` | Can You Predict Pure Luck? |
| `life` | How Did Life Start From Nothing? |
| `exist` | Why Does Anything Exist at All? |
| `million` | How Fast Can One Become a Million? |
| `genes` | Are You Just a Ride for Your Genes? |
| `fool` | How Easily Can You Fool Yourself? |
| `cell` | Can One Brain Cell Learn Anything? |
| `ratio` | Why Are Half of All Babies Boys? |
| `hats` | Why Do We Only Help People Like Us? |
| `vote` | Can the Least Popular Person Win an Election? |
| `quit` | Should You Quit or Keep Looking? |
| `snow` | Why Does One Person Do All the Work? |
| `full` | What Happens When a Town Gets Too Full? |
| `line` | How Many People Will Ever Live? |
| `old` | Why Doesn't Anything Live Forever? |
| `lines` | Why the Other Line Always Moves Faster (I Ran It 10,000 Times) |
| `jam` | One Driver Taps the Brakes. Watch the Whole Road. |
| `ants` | How Do Ants Build a City With No Boss? |

## What these are

Simple models, built to make one idea visible. Each video says what its model leaves out, and the sources for the idea are in the video description.
