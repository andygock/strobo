# strobo

A simple black/white stroboscopic viewport flasher with frequency and duty-cycle controls.

<!-- ![strobo screenshot](https://via.placeholder.com/400x300/000000/FFFFFF?text=strobo) -->

## Features

- **Adjustable Frequency**: Control the flash rate from 0.5 Hz to 30 Hz
- **Duty Cycle Control**: Set the percentage of time the screen is white (1-99%)
- **Start/Stop Toggle**: Easy on/off control with visual feedback
- **Offline Support**: Works without internet connection thanks to service worker caching
- **Mobile Friendly**: Touch controls and responsive design
- **Keyboard Shortcuts**:
  - `Space`: Start/Stop the strobe
  - `Escape`: Stop the strobe
- **Wake Lock**: Keeps screen awake while running (when supported)
- **Settings Persistence**: Remembers your frequency and duty cycle settings

## How to Use

1. Open `index.html` in a modern web browser
2. Adjust the frequency slider or input for desired flash rate (Hz)
3. Set the duty cycle to control how long each flash lasts (percentage)
4. Click "Start" or press `Space` to begin flashing
5. The entire viewport will alternate between black and white
6. Click "Stop" or press `Space` again to stop
7. On mobile, tap the flashing area to toggle

## Technical Details

- **Frequency Range**: 0.5 - 30.0 Hz
- **Duty Cycle Range**: 1 - 99%
- **Timing**: Uses `requestAnimationFrame` for smooth, high-precision timing
- **Phase Continuity**: Maintains visual phase when adjusting settings mid-run
- **Caching**: Service worker caches the app for offline use
- **Browser Support**: Modern browsers with ES6+ support

## Files

- `index.html` - Main HTML structure and UI
- `script.js` - Application logic and controls
- `style.css` - Styling and responsive design
- `sw.js` - Service worker for offline functionality

## Development

### Service Worker Toggle

In `script.js`, you can disable the service worker by changing:

```javascript
const ENABLE_SERVICE_WORKER = false; // Set to false to disable
```

(currently disabled)

### Running Locally

Simply open `index.html` in your browser. No build process required.

### Browser Compatibility

Requires a modern browser with:
- ES6+ JavaScript support
- Service Worker API (for offline support)
- Wake Lock API (optional, for screen wake lock)

## License

This project is open source. See the GitHub repository for license details.

## Links

- [GitHub Repository](https://github.com/andygock/strobo)
- [Live Demo](https://andygock.github.io/strobo/)


## Safety Warning

⚠️ **Use with caution**: Stroboscopic effects may trigger seizures in people with photosensitive epilepsy. Consult a medical professional before use if you have any concerns.</content>
<parameter name="filePath">s:\www\strobo\README.md