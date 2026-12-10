let frameTime = 0;
window.requestAnimationFrame = callback => window.setTimeout(() => {
  frameTime += 16;
  callback(frameTime);
}, 16);
window.cancelAnimationFrame = timer => window.clearTimeout(timer);
