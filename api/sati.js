import live from '../worker/live.mjs';

// Vercel koristi isti izvor i provjeru podataka kao lokalni server i Worker.
export default {
  fetch(request) {
    return live.fetch(request, {});
  }
};
