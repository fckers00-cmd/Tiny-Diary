# Tiny Diary

Tiny Diary is a small offline-first diary prototype for short notes, camera capture, photo uploads, GPS coordinates, optional location names, timeline view, calendar view, and JSON backup/import.

## Try It

Open `index.html` in a browser, or publish the repository with GitHub Pages.

## GitHub Pages

After these files are uploaded to the `main` branch, enable GitHub Pages:

1. Open repository **Settings**.
2. Open **Pages**.
3. Set **Source** to **Deploy from a branch**.
4. Set **Branch** to `main` and folder to `/ (root)`.
5. Save.

The app should become available at:

`https://fckers00-cmd.github.io/Tiny-Diary/`

## Notes

Diary entries and photos are stored in the browser's local storage on the device that opens the app. They are not uploaded to GitHub.

GPS requires browser location permission and works best when the app is opened through HTTPS, such as GitHub Pages.
Camera capture uses the mobile browser's native camera picker.
When a new GPS point is within 100 meters of a previous entry with a location name, Tiny Diary suggests reusing that name.
