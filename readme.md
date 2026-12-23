# Repackaged Bosch Island Application

Bosch Island is a voice chat application specifically built for Bosch servers in the video game "The Isle". The application is an electron app, but is only available for windows PCs, with no easy way to get it working for linux. This repo attempts to unpackage and repackage the electron app to work on linux natively.

Some features will not work. The windows version of the app includes local captioning, but that relies on native windows libraries, and will not work directly with a simple repackage. The application seems to launch and otherwise function fine without them, so I would consider that a "nice to have", but absolutely not a "must have".

## What is this repackaging effort?

I have literally just unpackaged the existing electron app installed by the official installer, slapped it into a new electron project, and formatted the files so I can try to add the required fixes. Very little else has been done so far.

## Building

Currently this repo can be built like any other typically electron application. You must have `npm` installed, the easiest way to do this is first by intalling nvm (available [here](https://github.com/nvm-sh/nvm?tab=readme-ov-file)). After `nvm` is installed, `npm` can be installed by running `nvm install node`. Next, install the electron build tools using `npm install electron --save-dev`.

Finally, you can build and run the application by running `npm run start` in this directory.

## Pre-built binaries

Currently not available. The application doesn't fully work at the moment, and I want to prioritize getting it working than setting up a whole github release pipeline. If I get it working then I want to include pre-built binaries for folks who don't want to build from source.

## What works now

* Hearing other players
* Speaking using PTT with major restrictions
    * The application must be focused
    * The PTT button must be a controller, not a keyboard/mouse
* Live map
* Storage
* Daily Reward
* Home page

## Next steps

My number one priority is getting PTT working without the application being in focus. This should be relatively easy (I hope). After that, I want to get keyboard bindings working, since using a controller just for PTT is absolutely a hack that I don't want to have to use.
