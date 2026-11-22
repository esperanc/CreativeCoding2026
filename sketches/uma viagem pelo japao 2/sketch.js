// ============================================================
// Uma viagem pelo Japão
// A traveler walks through Tokyo, Kyoto, Nara, Osaka and Hiroshima.
// Each city is a small 3D world with its own song.
// p5.js 2.x, WEBGL mode.
// ============================================================

// ---------- Settings ----------

const TRIP = ['Tokyo', 'Kyoto', 'Nara', 'Osaka', 'Hiroshima']; // order of the trip
const FADE = 4;           // seconds of transition between cities
const END_HOLD = 4;       // seconds the end card stays before going back to the start
const MIN_CITY = 12;      // shortest and longest a city can last (seconds)
const MAX_CITY = 36;
const MAX_PIXELS_3D = 1600 * 900; // the 3D image never uses more pixels than this.
                                   // On a big screen it is drawn smaller and stretched,
                                   // so the film stays smooth. Raise it on a fast computer

// ---------- Music ----------
// Each city plays only one piece of its song (the chorus), and the city
// lasts exactly as long as that piece. Write the times as 'm:ss', the way
// they show up on YouTube or Spotify.
// To find the times, use the tuner: set TUNE below to a city name.
const SONGS = {
  Tokyo:     { file: 'tokyo.mp3',     title: 'Meiko - Fantasy',               from: '1:51', to: '2:15' },
  Kyoto:     { file: 'kyoto.mp3',     title: 'Narpy - Cherry Blossoms',       from: '0:02', to: '0:26' },
  Nara:      { file: 'nara.mp3',      title: 'Ghibli - Always With Me',       from: '1:00', to: '1:24' },
  Osaka:     { file: 'osaka.mp3',     title: 'Miki Matsubara - Stay With Me', from: '1:01', to: '1:25' },
  Hiroshima: { file: 'hiroshima.mp3', title: 'Ryuichi Sakamoto - Merry Christmas, Mr. Lawrence', from: '0:30', to: '0:56' },
};

// Tuner: put a city name here (e.g. 'Osaka') to open a screen for picking
// that song's chorus instead of playing the film. Set it back to null when done.
const TUNE = null;

const WALK_SPEED = 18;    // world units per second (the traveler is ~23 units tall)
const M = 14;             // units per meter: she is 1.65 m tall, about 23 units.
                          // Every object is sized in meters * M so it matches her
const NEAR = 4;           // camera clipping planes (the fog shader needs them too)
const FAR = 7000;

const JP_SERIF = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif';
const JP_SANS = '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif';
const LATIN_SERIF = 'Georgia, "Times New Roman", serif';

// Palettes
const VERMILION = [214, 74, 34];
const MAPLE = [[196, 58, 40], [222, 96, 46], [234, 142, 58], [168, 40, 42]];
const GINKGO = [[236, 194, 58], [246, 214, 90], [222, 170, 40]];
const LEAFY = [[62, 104, 58], [78, 122, 64], [52, 90, 54], [96, 134, 70]];
const NEON = [[255, 70, 160], [60, 220, 255], [255, 210, 70], [150, 100, 255], [90, 255, 170], [255, 120, 60]];
const WARM_WINDOWS = [[255, 214, 150], [255, 236, 190], [190, 220, 255]];
const CITY_CLOTHES = [[40, 40, 48], [70, 64, 60], [30, 36, 54], [96, 80, 70], [56, 60, 66], [120, 110, 100], [140, 60, 60]];
const KIMONO = [[196, 60, 80], [70, 90, 150], [230, 170, 190], [90, 130, 110], [220, 190, 120], [120, 70, 130], [240, 236, 226]];
const TOKYO_WORDS = ['ラーメン', 'カラオケ', '居酒屋', '寿司', 'ゲーム', '喫茶', 'ホテル', '焼肉'];
const OSAKA_WORDS = ['たこ焼き', 'お好み焼', '串カツ', 'ふぐ', '道頓堀', '居酒屋', '食堂'];

let cities = [];
let fbA, fbB;     // each city is drawn into its own framebuffer
let post;         // shader that adds sky, fog, the transition and the film look
let ui;           // 2D layer for titles (text is simpler in 2D)
let cnv;
let started = false;
let starting = false;
let paused = false;
let pausing = false;  // waiting for the browser to resume the audio
let pausedAt = 0;     // performance.now() when it was paused
let resetAt = -1e9;   // millis() when the film went back to the start screen
let startPerf = 0;   // performance.now() when the film started
let audioStart = 0;  // audioCtx.currentTime when the film started
let eyeNow = [0, 0, 0]; // where the camera is in the world, this frame

// ---------- Camera shots ----------
// Every shot is described relative to the traveler: the camera orbits around
// her (yaw 0 = right behind her, positive = to her right), at some height and
// distance, and looks at a point 'ahead' of her at height 'lookY'.
// Each city lists [time, shot] keys; the camera glides from one key to the next.
// Negative times count from the end of the city (-4 = 4 seconds before it ends).
// Every city starts and ends on 'follow', so the transitions always line up.
const SHOTS = {
  follow:   { yaw: 0,    height: 15, dist: 44, lookY: -12, ahead: 100, fov: 0.95 },
  close:    { yaw: 0.22, height: 18, dist: 29, lookY: -15, ahead: 50,  fov: 0.85 },
  low:      { yaw: 0.12, height: 3,  dist: 30, lookY: -30, ahead: 70,  fov: 1.05 },
  wide:     { yaw: 0,    height: 34, dist: 95, lookY: -14, ahead: 140, fov: 0.8 },
  crane:    { yaw: 0,    height: 150, dist: 95, lookY: -40, ahead: 180, fov: 0.95 },
  rear34:   { yaw: 0.32, height: 12, dist: 21, lookY: -12, ahead: 18,  fov: 0.95 },
  side:     { yaw: 1.4,  height: 13, dist: 26, lookY: -11, ahead: 8,   fov: 1.15 },
  river:    { yaw: 1.45, height: 27, dist: 50, lookY: -20, ahead: 12,  fov: 0.95 },
  parkSide: { yaw: -1.4, height: 16, dist: 40, lookY: -12, ahead: 10,  fov: 0.85 },
  farewell: { yaw: 0.55, height: 62, dist: 70, lookY: -8,  ahead: 25,  fov: 0.9 },
  seated:   { yaw: -1.25, height: 13, dist: 40, lookY: -16, ahead: 4,  fov: 0.9 },
  goodbye:  { yaw: -1.2,  height: 20, dist: 75, lookY: -22, ahead: 4,  fov: 0.9 }, // slowly pulls away as the film fades // behind her on the bench, the river ahead
};

// ---------- Setup and main loop ----------

function setup() {
  // The page itself: no margins or scrollbars, black around the film
  document.body.style.margin = '0';
  document.body.style.overflow = 'hidden';
  document.body.style.background = '#000';

  cnv = createCanvas(windowWidth, windowHeight, WEBGL);
  cnv.style('display', 'block');
  cursor('grab');
  // Framebuffers made without a size follow the canvas size automatically
  fbA = createFramebuffer();
  fbB = createFramebuffer();
  ui = createGraphics(width, height);
  post = createShader(POST_VERT, POST_FRAG);
  textureMode(NORMAL);   // texture coordinates from 0 to 1...
  textureWrap(REPEAT);   // ...and above 1 the image repeats (used for building windows)
  fitDensity();

  const MAKERS = { Tokyo: makeTokyo, Kyoto: makeKyoto, Nara: makeNara, Osaka: makeOsaka, Hiroshima: makeHiroshima };

  // Timeline: each city starts where the previous one ended
  let t0 = 0;
  TRIP.forEach((name, k) => {
    let cfg = SONGS[name];
    let from = toSeconds(cfg.from);
    let len = toSeconds(cfg.to) - from;
    if (len < MIN_CITY || len > MAX_CITY) {
      console.warn(`${name}: o trecho tem ${len}s, vou usar entre ${MIN_CITY} e ${MAX_CITY}s`);
    }
    // The traveler stops walking at the end of the last city
    let info = { duration: constrain(len, MIN_CITY, MAX_CITY), stops: k === TRIP.length - 1 };
    let city = MAKERS[name](info);
    Object.assign(city, info, { t0, songFrom: from, song: makeSong(cfg.file) });
    city.song.onReady = () => scheduleSong(city); // in case it loads after the click
    cities.push(city);
    t0 += info.duration;
  });

  if (!TUNE) warmUp();
}

// '1:05' -> 65. Also accepts '1:05.5' for half seconds.
function toSeconds(mmss) {
  let parts = String(mmss).split(':').map(Number);
  let secs = parts[0] * 60 + parts[1];
  if (parts.length !== 2 || isNaN(secs)) {
    console.warn('Tempo inválido: "' + mmss + '". Use o formato m:ss, por exemplo 1:05');
    return 0;
  }
  return secs;
}

// The canvas always fills the window, whatever its shape (press F for
// fullscreen). Everything uses width and height, so it adapts by itself:
// the camera's perspective, the letterbox, the sky shader, the titles.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  ui.remove();
  ui = createGraphics(width, height); // the 2D layer for titles must match the canvas
  fitDensity();
}

// How many pixels the 3D image gets. Up to MAX_PIXELS_3D it is drawn at the
// real size of the window; above that, smaller (the post shader stretches it)
function fitDensity() {
  let d = min(1, sqrt(MAX_PIXELS_3D / (width * height)));
  fbA.pixelDensity(d);
  fbB.pixelDensity(d);
}

// The music is the boss: if the film clock drifts away from the audio clock
// (the sound card can take a moment to wake up after a pause, for example),
// the film catches up gently, or jumps if it is very far off
function syncClocks() {
  if (!started || paused || audioCtx.state !== 'running') return;
  let err = audioCtx.currentTime - audioStart - (performance.now() - startPerf) / 1000;
  if (abs(err) > 0.5) startPerf -= err * 1000;
  else if (abs(err) > 0.02) startPerf -= err * 1000 * 0.1;
}

// Seconds of film played so far. While paused the clock stands still:
// pausedAt is "now" frozen at the moment of the pause
function filmTime() {
  if (!started) return 0;
  let now = paused ? pausedAt : performance.now();
  return max(0, (now - startPerf) / 1000);
}

// The ending, in the last city (seconds before its end):
//   17 → 12   she drifts to the river side, walking past the bench on its
//             outer side (so her legs never cross it)
//   12 → 9    she slows down (constant braking) and stops in front of the bench
//    9 → 7.6  she turns to face the river, stepping back toward the bench
//  7.4 → 5.6  she sits down, and stays there until the end
const ENDING = { drift: 17, brake: 12, stop: 9, turn: 7.6, sit: 7.4, seated: 5.6 };
const SIT = {
  lane: 19.5,  // x where she walks past the bench (its front edge is at 15.25)
  x: 16.8,     // where she stands before sitting: her calves just clear the seat
  back: 4.8,   // how far back the hips go to land on the seat (bench at x = 12)
  hip: 6.45,   // hip height when seated: seat at 5.4 (0.39 m, fits her legs) + 1
  foot: 4.6,   // feet in front of the hips, under the knees
};

// How far the traveler has walked after t seconds in a city
function walkDist(city, t) {
  if (!city.stops) return WALK_SPEED * t;
  let t1 = city.duration - ENDING.brake;
  let D = ENDING.brake - ENDING.stop;
  if (t < t1) return WALK_SPEED * t;
  let u = min(t - t1, D);
  return WALK_SPEED * (t1 + u - (u * u) / (2 * D));
}

// 1 while walking, going to 0 as she stops (used to calm the gait down)
function walkAmount(city, t) {
  if (!city.stops) return 1;
  return constrain(1 - (t - (city.duration - ENDING.brake)) / (ENDING.brake - ENDING.stop), 0, 1);
}

// Everything about where the traveler is and what she is doing at time t:
// position (x, z), which way she faces (heading, an angle for rotateY),
// how much she is walking (walk) and how much she is seated (sit), both 0..1
function travelerPose(city, t) {
  let pose = { x: 0, z: -walkDist(city, t), heading: 0, walk: walkAmount(city, t), sit: 0 };
  if (!city.stops) return pose;
  let D = city.duration;
  let xAt = (tt) => SIT.lane * ease(map(tt, D - ENDING.drift, D - ENDING.brake, 0, 1));
  // the small step back while turning
  let back = ease(map(t, D - ENDING.stop, D - ENDING.turn, 0, 1));
  pose.x = xAt(t) - (SIT.lane - SIT.x) * back;
  // While drifting she faces the way she moves (a small angle toward the river)
  let dx = xAt(t + 0.1) - xAt(t - 0.1);
  let dz = walkDist(city, t + 0.1) - walkDist(city, t - 0.1);
  let moving = dz > 0.01 ? -atan2(dx, dz) : 0;
  let turn = ease(map(t, D - ENDING.stop, D - ENDING.turn, 0, 1));
  pose.heading = lerp(moving, -HALF_PI, turn); // -HALF_PI: facing +x, the river
  pose.sit = ease(map(t, D - ENDING.sit, D - ENDING.seated, 0, 1));
  return pose;
}

function ease(u) {
  u = constrain(u, 0, 1);
  return u * u * (3 - 2 * u);
}

function draw() {
  if (TUNE) {
    drawTuner();
    return;
  }
  let last = cities[cities.length - 1];
  let total = last.t0 + last.duration;
  syncClocks();
  let elapsed = filmTime();

  // After the end card, back to the start screen, ready to play again
  if (started && !paused && elapsed >= total + END_HOLD) {
    resetFilm();
    elapsed = 0;
  }

  // Which city are we in? The last one whose start time has passed
  let i = 0;
  while (i < cities.length - 1 && elapsed >= cities[i + 1].t0) i++;
  let cur = cities[i];
  let next = cities[i + 1];
  let local = elapsed - cur.t0; // seconds into this city

  // 0..1 during the last FADE seconds of a city, with soft start and end
  let fade = ease(map(local, cur.duration - FADE, cur.duration, 0, 1));
  let blending = next && fade > 0;

  // One camera for both cities, so they line up during the transition
  let cam = camMode === 'auto' ? cameraFor(cur, local, elapsed) : mouseCamera(cur, travelerPose(cur, local).x);
  renderCity(fbA, cur, local, cam);
  if (blending) {
    // The next city starts a few seconds "early" (negative time), so the
    // walk is already moving when it appears and continues without a jump
    renderCity(fbB, next, local - cur.duration, cam);
  }

  let black = 0;
  if (!started) {
    // dim the first frame behind the start card (coming out of black after a reset)
    black = lerp(1, 0.45, ease((millis() - resetAt) / 1500));
  }
  else if (!next) black = fade; // last city fades to black
  if (paused) black = max(black, 0.4);

  composite(cur, blending ? next : null, fade, black, cam);
  drawUI(i, local, elapsed, elapsed >= total);
}

// ---------- Free camera (mouse) ----------
// The camera orbits around the traveler: drag to turn around her and up/down,
// scroll to get closer or farther. 'orbit' is where the mouse wants it,
// 'orbitNow' follows it a little each frame, so the movement is smooth.
// Press C to switch to the automatic shots (the SHOTS table), R to reset.

let camMode = 'mouse';
const ORBIT_START = { yaw: 0, pitch: 0.07, dist: 44 }; // same as the 'follow' shot
let orbit = { ...ORBIT_START };
let orbitNow = { ...ORBIT_START };
let pressX = 0, pressY = 0, dragging = false;
let toast = '', toastAt = -1e9; // short message after pressing C

function mouseCamera(city, baseX) {
  for (let k in orbit) orbitNow[k] = lerp(orbitNow[k], orbit[k], 0.12);
  let { yaw, pitch } = orbitNow;
  let r = orbitNow.dist; // ('dist' is a p5 function, so not used as a variable name)
  let eye = [sin(yaw) * cos(pitch) * r, -12 - sin(pitch) * r, cos(yaw) * cos(pitch) * r];
  eye[1] = min(eye[1], -2); // never under the ground

  // Don't go through the walls: if the camera would be outside the street,
  // pull it closer (keeping the same direction)
  let [x0, x1] = city.room;
  let ex = baseX + eye[0]; // where the camera would be in the world
  if ((ex < x0 || ex > x1) && abs(eye[0]) > 0.01) {
    let s = ((ex < x0 ? x0 : x1) - baseX) / eye[0];
    eye[0] *= s;
    eye[2] *= s;
  }

  // Seen from behind, look far down the street (the traveler sits low in the
  // frame and the city opens up ahead). From the side or the front, look at her
  let ahead = 8 + 92 * pow(max(0, cos(yaw)), 2) * cos(pitch);
  return { eye, center: [0, -12, -ahead], fov: 0.95 };
}

// Camera for a city at time t: finds the two keys around t and glides between them
function cameraFor(city, t, global) {
  let keys = city.shots
    .map(([at, name]) => [at < 0 ? city.duration + at : at, name])
    .sort((a, b) => a[0] - b[0]);
  let a = keys[0];
  let b = keys[0];
  for (let k = 0; k < keys.length; k++) {
    if (keys[k][0] <= t) {
      a = keys[k];
      b = keys[min(k + 1, keys.length - 1)];
    }
  }
  let u = b[0] > a[0] ? constrain((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
  u = u * u * u * (u * (6 * u - 15) + 10); // smootherstep: starts and stops gently
  let A = SHOTS[a[1]];
  let B = SHOTS[b[1]];
  let s = {};
  for (let prop in A) s[prop] = lerp(A[prop], B[prop], u);

  // A little breathing, like a camera held by hand
  let hx = (noise(global * 0.25) - 0.5) * 1.2;
  let hy = (noise(global * 0.25 + 50) - 0.5) * 0.8;

  return {
    eye: [sin(s.yaw) * s.dist + hx, -s.height + hy, cos(s.yaw) * s.dist],
    center: [0, s.lookY, -s.ahead],
    fov: s.fov,
  };
}

// Draws one city (scene + traveler + particles) into a framebuffer
function renderCity(fb, city, t, cam) {
  let pose = travelerPose(city, t);
  let z = pose.z; // the traveler walks toward -z
  let x = pose.x;
  eyeNow = [x + cam.eye[0], cam.eye[1], z + cam.eye[2]];

  fb.begin();
  drawingContext.enable(drawingContext.DEPTH_TEST);
  background(0);
  perspective(cam.fov, width / height, NEAR, FAR);
  camera(x + cam.eye[0], cam.eye[1], z + cam.eye[2], x + cam.center[0], cam.center[1], z + cam.center[2], 0, 1, 0);

  noLights();
  city.lights();
  city.draw(z, t);

  noLights();     // a city may turn lights off for glowing things,
  city.lights();  // so the traveler gets the city's light again
  drawTraveler(pose);
  drawParticles(city, z, t);
  fb.end();
}

// Draws every city once before the film starts. The first time something is
// drawn, the browser has to upload its textures and compile its shaders, and
// that made the film stall when a new city appeared. Now it happens here.
function warmUp() {
  for (let c of cities) {
    renderCity(fbA, c, 1, cameraFor(c, 1, 0));
    renderCity(fbB, c, c.duration - 1, cameraFor(c, c.duration - 1, 0));
  }
  composite(cities[0], cities[1], 0.5, 0, cameraFor(cities[0], 0, 0));
}

// Combines the framebuffers on screen through the post shader
function composite(a, b, fade, black, cam) {
  // Where is the camera looking? The sky needs it to place the horizon,
  // the sun and the clouds where they would really be
  let dx = cam.center[0] - cam.eye[0];
  let dy = cam.center[1] - cam.eye[1];
  let dz = cam.center[2] - cam.eye[2];
  let view = {
    yaw: atan2(dx, -dz),
    pitch: atan2(-dy, sqrt(dx * dx + dz * dz)),
    fovY: cam.fov,
    fovX: 2 * atan(tan(cam.fov / 2) * width / height),
  };
  view.horizon = 0.5 - tan(view.pitch) / (2 * tan(view.fovY / 2));

  drawingContext.disable(drawingContext.DEPTH_TEST);
  shader(post);
  post.setUniform('texA', fbA.color);
  post.setUniform('depthA', fbA.depth);
  post.setUniform('texB', fbB.color);
  post.setUniform('depthB', fbB.depth);
  setSky('A', a.sky, view);
  setSky('B', (b || a).sky, view);
  post.setUniform('mixAmt', b ? fade : 0);
  post.setUniform('black', black);
  post.setUniform('time', millis() / 1000);
  post.setUniform('res', [width, height]);
  post.setUniform('near', NEAR);
  post.setUniform('far', FAR);
  post.setUniform('horizon', view.horizon);
  post.setUniform('viewYaw', view.yaw);
  post.setUniform('fov', [view.fovX, view.fovY]);
  noStroke();
  plane(1, 1); // the vertex shader stretches it over the whole screen
  resetShader();
}

function setSky(s, sky, view) {
  post.setUniform('top' + s, sky.top);
  post.setUniform('hor' + s, sky.hor);
  post.setUniform('sunCol' + s, sky.sunCol);
  // sunPos is where the sun is when the camera looks straight ahead;
  // turning the camera moves it the other way on screen
  post.setUniform('sunPos' + s, [sky.sunPos[0] - view.yaw / view.fovX, sky.sunPos[1] + view.horizon - 0.5]);
  post.setUniform('fog' + s, sky.fog);
  post.setUniform('stars' + s, sky.stars);
  post.setUniform('clouds' + s, sky.clouds || 0);
}

// ---------- Music ----------
// Songs are played with the Web Audio API instead of <audio>.
// Each mp3 is downloaded and decoded into memory once, so the song can
// start at any second instantly.

let audioCtx;
let missingSongs = [];

function makeSong(path) {
  if (!audioCtx) audioCtx = new AudioContext();
  let song = { path, buffer: null, source: null, gain: null, onReady: null };
  fetch(path)
    .then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    })
    .then((data) => audioCtx.decodeAudioData(data))
    .then((buffer) => {
      song.buffer = buffer;
      if (song.onReady) song.onReady();
    })
    .catch((err) => {
      // Shown on the start screen and in the console
      missingSongs.push(path);
      console.warn('Música não carregou: ' + path, err);
    });
  return song;
}

// Click (or space): the first one starts the film, then each one pauses / plays
// A click (press and release without moving) starts or pauses the film.
// Pressing and dragging moves the camera instead.
function mousePressed() {
  if (TUNE) {
    tunerClick();
    return;
  }
  pressX = mouseX;
  pressY = mouseY;
  dragging = false;
}

function mouseDragged() {
  if (TUNE) return;
  if (dist(mouseX, mouseY, pressX, pressY) > 5) dragging = true;
  if (!dragging || camMode !== 'mouse') return;
  orbit.yaw -= movedX * 0.006;
  orbit.pitch = constrain(orbit.pitch + movedY * 0.005, -0.2, 1.35);
  cursor('grabbing');
}

function mouseReleased() {
  if (TUNE) return;
  cursor('grab');
  if (dragging) return;
  if (!started) startFilm();
  else togglePause();
}

function mouseWheel(event) {
  if (TUNE || camMode !== 'mouse') return;
  let d = event.deltaY ?? event.delta ?? 0;
  orbit.dist = constrain(orbit.dist * (1 + d * 0.001), 16, 160);
  return false; // don't scroll the page
}

// Browsers only allow audio after a user gesture,
// so the click that starts the film also turns sound on
function startFilm() {
  if (starting) return;
  starting = true;
  audioCtx.resume().then(() => {
    // The film clock and the audio clock start at the same instant
    startPerf = performance.now();
    audioStart = audioCtx.currentTime;
    started = true;
    for (let c of cities) scheduleSong(c);
  });
}

// Everything back to how it was before the first click. The songs already
// stopped by themselves (each one was scheduled to stop), but they are stopped
// again just in case, and marked as not scheduled so the next play schedules them anew
function resetFilm() {
  for (let c of cities) {
    try {
      if (c.song.source) c.song.source.stop();
    } catch (e) {} // it had already stopped
    c.song.source = null;
    c.song.scheduled = false;
  }
  started = false;
  starting = false;
  paused = false;
  pausing = false;
  resetAt = millis();
}

// Pausing is simple because all the music is already scheduled on the audio
// clock: suspending the AudioContext freezes that clock, and every song,
// fade and crossfade waits exactly where it was. The film clock is frozen too
// (filmTime uses pausedAt), and on play we push startPerf forward by the time
// spent paused, so that time doesn't count. Both clocks resume in step.
function togglePause() {
  if (pausing) return;
  if (!paused) {
    paused = true;
    pausedAt = performance.now();
    audioCtx.suspend();
  } else {
    pausing = true;
    audioCtx.resume().then(() => {
      startPerf += performance.now() - pausedAt;
      paused = false;
      pausing = false;
    });
  }
}

// The whole song is planned ahead on the audio clock, right after the click:
// when it starts, from which second, and its volume over time. Nothing about
// the music changes frame by frame anymore, so a slow frame can't make it skip.
// Each song is in sync with the film: when city k starts, its song is exactly
// at 'from'. So the next song starts FADE seconds before its chorus, and those
// seconds of lead-in are what you hear fading in.
function scheduleSong(c) {
  let song = c.song;
  if (!started || !song.buffer || song.scheduled) return;
  let first = c === cities[0];
  let tStart = first ? 0 : c.t0 - FADE;      // film time when it becomes audible
  let tEnd = c.t0 + c.duration;              // film time when it is silent again
  let now = audioCtx.currentTime - audioStart;
  if (now >= tEnd) return;                   // loaded too late, its city is over
  let from = max(tStart, now);
  let offset = c.songFrom + (from - c.t0);   // second of the song at that moment
  if (offset < 0) {
    from -= offset;
    offset = 0;
  }
  if (offset >= song.buffer.duration) {
    console.warn(song.path + ': o trecho começa depois do fim da música');
    return;
  }
  song.gain = audioCtx.createGain();
  song.gain.connect(audioCtx.destination);
  song.source = audioCtx.createBufferSource();
  song.source.buffer = song.buffer;
  song.source.connect(song.gain);

  // Volume curve, 30 points per second, handed to the browser all at once
  let n = max(2, ceil((tEnd - from) * 30));
  let volumes = new Float32Array(n);
  for (let k = 0; k < n; k++) volumes[k] = songVolume(c, lerp(from, tEnd, k / (n - 1)));
  song.gain.gain.setValueCurveAtTime(volumes, audioStart + from, tEnd - from);
  song.source.start(audioStart + from, offset);
  song.source.stop(audioStart + tEnd + 0.1);
  song.scheduled = true;
}

// Volume of a city's song at film time t (0..1).
// Equal-power crossfade: sin/cos curves keep the total loudness steady in the
// middle of the fade (two straight lines make a dip there).
function songVolume(c, t) {
  let up = c === cities[0] ? t / 0.8 : (t - (c.t0 - FADE)) / FADE;
  let down = (c.t0 + c.duration - t) / FADE;
  return sin(constrain(up, 0, 1) * HALF_PI) * sin(constrain(down, 0, 1) * HALF_PI);
}

// Used by the tuner: start playing from a given second
function startSong(song, offset) {
  if (offset >= song.buffer.duration) {
    console.warn(song.path + ': o trecho começa depois do fim da música');
    return;
  }
  song.gain = audioCtx.createGain();
  song.gain.connect(audioCtx.destination);
  song.source = audioCtx.createBufferSource(); // a source plays once, so a new one each time
  song.source.buffer = song.buffer;
  song.source.connect(song.gain);
  song.source.start(0, offset);
  song.startedAt = audioCtx.currentTime - offset; // so position = audioCtx.currentTime - startedAt
}

function stopSong(song) {
  if (!song.source) return;
  song.source.stop();
  song.source.disconnect();
  song.gain.disconnect();
  song.source = null;
}

// ---------- Tuner (only used when TUNE is set) ----------
// Shows the whole song as a waveform so the chorus is easy to spot
// (it is usually the loudest, densest part). Mark the start and end,
// listen to it the way the film will play it, then copy the line into SONGS.

let tuner = null;

function setupTuner() {
  let city = cities.find((c) => c.name === TUNE);
  if (!city) return { error: 'Não existe cidade chamada "' + TUNE + '"' };
  let cfg = SONGS[TUNE];
  return {
    city, cfg, song: city.song,
    from: toSeconds(cfg.from), to: toSeconds(cfg.to),
    pos: 0,           // where the playhead is while paused
    playing: false,
    peaks: null,      // waveform, computed once the mp3 is loaded
  };
}

// Loudest sample in each slice of the song: one value per column on screen
function computePeaks(buffer, n) {
  let data = buffer.getChannelData(0);
  let chunk = floor(data.length / n);
  let peaks = [];
  for (let k = 0; k < n; k++) {
    let m = 0;
    for (let j = k * chunk; j < (k + 1) * chunk; j += 16) m = max(m, abs(data[j]));
    peaks.push(m);
  }
  return peaks;
}

function tunerPos() {
  if (!tuner.playing) return tuner.pos;
  return audioCtx.currentTime - tuner.song.startedAt;
}

function tunerPlay(at) {
  stopSong(tuner.song);
  audioCtx.resume();
  tuner.pos = constrain(at, 0, tuner.song.buffer.duration - 0.1);
  startSong(tuner.song, tuner.pos);
  tuner.playing = true;
}

function tunerPause() {
  tuner.pos = tunerPos();
  stopSong(tuner.song);
  tuner.playing = false;
}

// Plays the piece exactly like the film: fades in during the FADE seconds
// before 'from', and fades out during the last FADE seconds before 'to'
function tunerPreview() {
  let start = max(0, tuner.from - FADE);
  tunerPlay(start);
  let g = tuner.song.gain.gain;
  let now = audioCtx.currentTime;
  let toAt = now + (tuner.to - start);
  g.setValueAtTime(0, now);
  g.linearRampToValueAtTime(1, now + (tuner.from - start));
  g.setValueAtTime(1, toAt - FADE);
  g.linearRampToValueAtTime(0, toAt);
  tuner.stopAt = tuner.to;
}

// Waveform area on screen
const TX = 40, TW = 880, TY = 190, TH = 150;

function tunerClick() {
  if (!tuner || !tuner.song.buffer) return;
  audioCtx.resume();
  // The tuner is drawn on the stage (see updateStage), so the mouse is converted to it
  let mx = mouseX / SS - (SW - 960) / 2;
  let my = mouseY / SS - (SH - 540) / 2;
  if (my > TY - 20 && my < TY + TH + 20 && mx > TX && mx < TX + TW) {
    let t = map(mx, TX, TX + TW, 0, tuner.song.buffer.duration);
    tuner.stopAt = null;
    if (tuner.playing) tunerPlay(t);
    else tuner.pos = t;
  }
}

function keyPressed() {
  if (!TUNE) {
    if (key === 'f' || key === 'F') fullscreen(!fullscreen());
    if (key === 'c' || key === 'C') {
      camMode = camMode === 'mouse' ? 'auto' : 'mouse';
      toast = camMode === 'mouse' ? 'câmera livre: arraste para girar' : 'câmera automática';
      toastAt = millis();
    }
    if (key === 'r' || key === 'R') orbit = { ...ORBIT_START };
    if (key === ' ') {
      if (!started) startFilm();
      else togglePause();
      return false; // keeps the page from scrolling
    }
    return;
  }
  if (!tuner || !tuner.song.buffer) return;
  let jump = keyIsDown(SHIFT) ? 5 : 1;
  let k = key.toLowerCase();
  tuner.stopAt = null;
  if (key === ' ') tuner.playing ? tunerPause() : tunerPlay(tunerPos());
  else if (key === 'ArrowLeft') jumpTuner(-jump);
  else if (key === 'ArrowRight') jumpTuner(jump);
  else if (k === 'i') tuner.from = round(tunerPos() * 10) / 10; // mark start
  else if (k === 'o') tuner.to = round(tunerPos() * 10) / 10;   // mark end
  else if (k === 'p') tunerPreview();
  else if (k === 'c') {
    navigator.clipboard.writeText(tunerLine()).catch(() => {});
    console.log(tunerLine());
  }
  return false; // keeps the page from scrolling with space and arrows
}

function jumpTuner(d) {
  let t = tunerPos() + d;
  if (tuner.playing) tunerPlay(t);
  else tuner.pos = constrain(t, 0, tuner.song.buffer.duration);
}

// 62.5 -> '1:02.5'
function formatTime(secs) {
  let m = floor(secs / 60);
  let sec = secs - m * 60;
  let txt = sec.toFixed(1);
  if (sec < 10) txt = '0' + txt;
  return m + ':' + txt.replace('.0', '');
}

function tunerLine() {
  let c = tuner.cfg;
  return `${TUNE}: { file: '${c.file}', title: '${c.title}', from: '${formatTime(tuner.from)}', to: '${formatTime(tuner.to)}' },`;
}

function drawTuner() {
  if (!tuner) tuner = setupTuner();
  background(18, 16, 26);
  updateStage();
  ui.clear();
  ui.push();
  ui.scale(SS);
  ui.translate((SW - 960) / 2, (SH - 540) / 2); // centered in the window
  ui.noStroke();
  ui.textFont(LATIN_SERIF);
  ui.textAlign(LEFT, BASELINE);

  if (tuner.error) {
    ui.fill(255, 150, 130);
    ui.textSize(18);
    ui.text(tuner.error + '. Use: ' + cities.map((c) => "'" + c.name + "'").join(', '), TX, 80);
    ui.pop();
    image(ui, -width / 2, -height / 2, width, height);
    return;
  }

  ui.fill(255);
  ui.textSize(24);
  ui.text('Ajuste da música: ' + TUNE, TX, 56);
  ui.fill(255, 160);
  ui.textSize(14);
  ui.text(tuner.cfg.title + '  ·  ' + tuner.cfg.file, TX, 80);

  let buf = tuner.song.buffer;
  if (!buf) {
    ui.fill(255, 200);
    ui.textSize(16);
    let msg = missingSongs.includes(tuner.cfg.file) ? 'Não achei o arquivo ' + tuner.cfg.file : 'carregando a música...';
    ui.text(msg, TX, 140);
    ui.pop();
    image(ui, -width / 2, -height / 2, width, height);
    return;
  }
  if (!tuner.peaks) tuner.peaks = computePeaks(buf, TW / 2);

  let dur = buf.duration;
  let pos = tunerPos();
  if (tuner.playing && tuner.stopAt && pos >= tuner.stopAt) tunerPause(); // end of preview
  if (tuner.playing && pos >= dur - 0.1) tunerPause();
  let xOf = (t) => map(t, 0, dur, TX, TX + TW);

  // Big clock
  ui.fill(255);
  ui.textSize(40);
  ui.text(formatTime(pos), TX, 140);
  ui.fill(255, 120);
  ui.textSize(16);
  ui.text(' / ' + formatTime(dur) + (tuner.playing ? '   ▶' : '   ❚❚'), TX + 130, 140);

  // Shaded areas: full volume (strong), fades (soft)
  ui.fill(255, 170, 80, 40);
  ui.rect(xOf(max(0, tuner.from - FADE)), TY, xOf(tuner.from) - xOf(max(0, tuner.from - FADE)), TH);
  ui.rect(xOf(tuner.to - FADE), TY, xOf(tuner.to) - xOf(tuner.to - FADE), TH);
  ui.fill(255, 170, 80, 80);
  ui.rect(xOf(tuner.from), TY, max(0, xOf(tuner.to - FADE) - xOf(tuner.from)), TH);

  // Waveform: one bar every 2 pixels
  let mid = TY + TH / 2;
  for (let k = 0; k < tuner.peaks.length; k++) {
    let x = TX + k * 2;
    let t = map(x, TX, TX + TW, 0, dur);
    let inside = t >= tuner.from && t <= tuner.to;
    ui.fill(inside ? color(255, 200, 130) : color(150, 150, 175));
    let h = max(1, tuner.peaks[k] * TH * 0.95);
    ui.rect(x, mid - h / 2, 1.4, h);
  }

  // Markers
  ui.textSize(12);
  ui.textAlign(CENTER, BASELINE);
  for (let [t, label] of [[tuner.from, 'início ' + formatTime(tuner.from)], [tuner.to, 'fim ' + formatTime(tuner.to)]]) {
    ui.fill(255, 200, 130);
    ui.rect(xOf(t) - 1, TY - 6, 2, TH + 12);
    ui.text(label, xOf(t), TY - 12);
  }
  ui.fill(255);
  ui.rect(xOf(pos) - 1, TY - 4, 2, TH + 8); // playhead

  // How long the city will last
  let len = tuner.to - tuner.from;
  ui.textAlign(LEFT, BASELINE);
  ui.textSize(13);
  ui.fill(len < MIN_CITY || len > MAX_CITY ? color(255, 150, 130) : color(255, 160));
  ui.text(`trecho: ${len.toFixed(1)}s (a cidade aceita de ${MIN_CITY} a ${MAX_CITY}s)`, TX, TY + TH + 30);

  // Instructions
  ui.fill(255, 200);
  ui.textSize(14);
  ui.text('espaço: tocar / pausar      ← →: voltar / avançar 1s (shift: 5s)      clique na onda: pular', TX, 418);
  ui.text('I: marcar início      O: marcar fim      P: ouvir como vai ficar no filme      C: copiar a linha', TX, 442);

  // The line to paste into SONGS
  ui.fill(255, 120);
  ui.textSize(12);
  ui.text('Cole esta linha na tabela SONGS (e depois volte TUNE para null):', TX, 482);
  ui.fill(255, 220, 160);
  ui.textFont('Menlo, Consolas, monospace');
  ui.textSize(12);
  ui.text(tunerLine(), TX, 504);

  ui.pop();
  image(ui, -width / 2, -height / 2, width, height);
}

// ---------- Titles (2D layer) ----------
// All the text is laid out on a "stage" 540 units tall, scaled to the window
// height (or to its width, if the window is narrow). A wider window just gives
// a wider stage (SW), so text never stretches and keeps its proportions.

let SS = 1;    // stage scale: window pixels per stage unit
let SW = 960;  // stage width and height, in stage units
let SH = 540;

function updateStage() {
  SS = min(width / 960, height / 540);
  SW = width / SS;
  SH = height / SS;
}

function drawUI(i, local, elapsed, ended) {
  // The 2D layer is sent to the GPU as a new image every frame it is drawn,
  // which is slow. So it is only drawn while there is something on it.
  let titleOn = local > 0.8 && local < 7;
  let toastOn = millis() - toastAt < 2000;
  if (started && !ended && !titleOn && !paused && !toastOn) return;

  updateStage();
  ui.clear();
  ui.push();
  ui.scale(SS);
  ui.drawingContext.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ui.drawingContext.shadowBlur = 18;
  ui.noStroke();
  if (!started) drawStartCard();
  else if (ended) drawEndCard();
  else if (titleOn) drawCityTitle(cities[i], i, local);
  if (started && paused) drawPauseCard(elapsed);
  if (toastOn) {
    ui.textFont(LATIN_SERIF);
    ui.textSize(13);
    ui.textAlign(RIGHT, BASELINE);
    ui.fill(255, 230 * min(1, (2000 - (millis() - toastAt)) / 400));
    ui.text(toast, SW - 40, SH * 0.09 + 30);
  }
  ui.pop();
  image(ui, -width / 2, -height / 2, width, height);
}

// Pause symbol in the middle, and a timeline of the trip in the bottom bar
function drawPauseCard(elapsed) {
  let last = cities[cities.length - 1];
  let total = last.t0 + last.duration;
  let cx = SW / 2, cy = SH * 0.28; // above her head
  ui.fill(255, 230);
  ui.rect(cx - 16, cy - 22, 10, 44, 2);
  ui.rect(cx + 6, cy - 22, 10, 44, 2);
  ui.textAlign(CENTER, CENTER);
  ui.textFont(LATIN_SERIF);
  ui.textSize(13);
  ui.fill(255, 190);
  ui.text('clique ou espaço para continuar', cx, cy + 46);

  let x0 = 60, x1 = SW - 60, y = SH - 22;
  let xOf = (t) => map(t, 0, total, x0, x1);
  ui.drawingContext.shadowBlur = 0;
  ui.fill(255, 60);
  ui.rect(x0, y - 1, x1 - x0, 2);
  ui.fill(255, 220);
  ui.rect(x0, y - 1, xOf(elapsed) - x0, 2);
  ui.textFont(JP_SERIF);
  ui.textSize(11);
  ui.textAlign(LEFT, BASELINE);
  for (let c of cities) {
    let on = elapsed >= c.t0 && elapsed < c.t0 + c.duration;
    ui.fill(255, on ? 240 : 120);
    ui.rect(xOf(c.t0), y - 4, 1, 8);  // where each city starts
    ui.text(c.kanji, xOf(c.t0) + 5, y - 9);
  }
  ui.circle(xOf(elapsed), y, 8);
  ui.textFont(LATIN_SERIF);
  ui.textAlign(RIGHT, BASELINE);
  ui.fill(255, 160);
  ui.text(formatClock(elapsed) + ' / ' + formatClock(total), x1, y - 9);
}

// 83.4 -> '1:23'
function formatClock(secs) {
  let m = floor(secs / 60);
  let s = floor(secs - m * 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function drawStartCard() {
  let cx = SW / 2, cy = SH / 2;
  ui.textAlign(CENTER, CENTER);
  ui.fill(255, 220);
  ui.textFont(JP_SERIF);
  ui.textSize(18);
  ui.text(cities.map((c) => c.kanji).join('  ·  '), cx, cy - 58);
  ui.fill(255);
  ui.textFont(LATIN_SERIF);
  ui.textSize(42);
  ui.text('Uma viagem pelo Japão', cx, cy - 8);
  let pulse = 0.55 + 0.45 * sin(millis() / 400);
  ui.fill(255, 200 * pulse);
  ui.textSize(13);
  ui.text(starting ? '' : 'clique ou aperte espaço para começar', cx, cy + 46);
  ui.fill(255, 110);
  ui.textSize(11);
  ui.text('espaço ou clique: pausar  ·  F: tela cheia', cx, cy + 68);
  ui.text('arraste: girar a câmera  ·  roda do mouse: zoom  ·  R: voltar a câmera  ·  C: câmera automática', cx, cy + 86);
  if (missingSongs.length > 0) {
    ui.fill(255, 150, 130);
    ui.textSize(11);
    ui.text('sem arquivo: ' + missingSongs.join(', '), cx, SH * 0.86);
  }
}

function drawEndCard() {
  ui.textAlign(CENTER, CENTER);
  ui.fill(255);
  ui.textFont(JP_SERIF);
  ui.textSize(64);
  ui.text('終', SW / 2, SH / 2 - 14);
  ui.fill(255, 170);
  ui.textFont(LATIN_SERIF);
  ui.textSize(13);
  ui.text('f i m', SW / 2, SH / 2 + 42);
}

function drawCityTitle(city, i, local) {
  // Fades in from 0.8s to 2s, holds, fades out from 5.5s to 7s
  let a = min(map(local, 0.8, 2, 0, 1, true), map(local, 5.5, 7, 1, 0, true));
  if (a <= 0) return;
  let x = 60;
  let y = SH * 0.09 + 78 + (1 - a) * 10; // drifts up as it appears

  ui.textAlign(LEFT, BASELINE);
  ui.fill(255, 255 * a);
  ui.textFont(JP_SERIF);
  ui.textSize(56);
  ui.text(city.kanji, x, y);

  ui.textFont(LATIN_SERIF);
  ui.textSize(14);
  ui.text(city.name.toUpperCase().split('').join(' '), x + 3, y + 32);
  ui.fill(255, 150 * a);
  ui.textSize(11);
  ui.text(`${i + 1} / ${cities.length}`, x + 3, y + 54);
}

// ---------- Traveler ----------
// The legs use inverse kinematics (IK): instead of choosing the joint angles,
// we choose where each foot should be, and compute the hip and knee angles
// that put it there. While a foot is on the ground it stays planted in the
// same spot of the world (no sliding), then it lifts, swings forward and lands.
// Everything else (hips, arms, torso, hair) follows the same gait cycle.

const SKIN = [236, 196, 166];
const HAIR = [44, 31, 28];
const HAIR_LIGHT = [72, 50, 40];
const COAT = [46, 98, 104];
const COAT_DARK = [34, 74, 80];
const JEANS = [48, 56, 82];
const PACK = [214, 160, 64];
const PACK_DARK = [176, 126, 46];

const STRIDE = 16;    // distance walked in one gait cycle (two steps)
const STANCE = 0.56;  // fraction of the cycle a foot spends on the ground
const THIGH = 4.9;
const SHIN = 4.6;
const ANKLE_H = 0.75; // ankle height above the ground when the foot is flat
const HIP_H = 9.7;    // average height of the hips
const BODY_W = 0.82;  // the body was modelled too wide: this slims the torso and coat
const HEAD = 0.72;    // and the head too big (chibi). These keep her in proportion
                      // with the people in the streets
// Seated arms, found the same way as the legs (law of cosines): shoulder at
// 7.1 above the hips, hand 3 forward and 1.2 above them, on the thigh. With the
// upper arm 3.6 long and the forearm + hand 3.9, the angles come out as these
const SEATED_ARM = { shoulder: 0.04, elbow: -0.95 };
const BEND_Y = -16.1; // where the hair bends over the backpack: just above its top
const BEND_Z = 3.8;   // and just behind its back (the backpack ends at z = 3.24)

// Where a foot is at a moment of the cycle.
// rel: how far ahead of the hips (negative = behind), lift: how high the ankle
// is above its resting height, pitch: foot angle (negative = toes up)
function footPose(c, offset, walk) {
  let reach = (STANCE * STRIDE) / 2;
  let u = posMod(c + offset, 1);
  let rel, lift, pitch;
  if (u < STANCE) {
    // On the ground. It moves back relative to the body at exactly the walking
    // speed, which means it stands still in the world
    let s = u / STANCE;
    rel = reach * (1 - 2 * s);
    let heel = max(0, 1 - s / 0.15);         // just landed on the heel: toes up
    let toe = max(0, (s - 0.75) / 0.25);     // about to leave: heel rises, rolls on the toes
    pitch = -0.22 * heel + 0.55 * toe;
    lift = 1.2 * sin(0.22 * heel) + 2.2 * sin(0.55 * toe); // the ankle rises when the foot rolls
  } else {
    // In the air: swings forward, fast in the middle, slow at both ends
    let s = (u - STANCE) / (1 - STANCE);
    let e = s * s * (3 - 2 * s);
    rel = -reach + 2 * reach * e;
    lift = lerp(1.2, 0.26, e) + 1.3 * sin(PI * s);
    pitch = lerp(0.55, -0.22, e);
  }
  // When she stops, the feet settle side by side on the ground
  let rest = offset === 0 ? 0.8 : -0.8;
  return { rel: lerp(rest, rel, walk), lift: lift * walk, pitch: pitch * walk };
}

function drawTraveler(pose) {
  let { x, z, heading, walk, sit } = pose;
  let c = -z / STRIDE;                     // how many gait cycles so far
  let right = footPose(c, 0, walk);
  let left = footPose(c, 0.5, walk);
  let mid = TWO_PI * (c - STANCE / 2);     // 0 when the right foot is right under the body
  let bob = 0.24 * cos(2 * mid) * walk;    // body is highest when a foot passes under it
  let sway = 0.16 * cos(mid) * walk;       // weight moves over the foot on the ground
  let pelvis = 0.011 * (right.rel - left.rel); // the hip of the forward leg turns forward
  let look = sin(-z / 70) * 0.25 * walk;   // now and then she looks around the city

  // Sitting down: the hips go down and back onto the seat, the feet stay
  // on the ground a little in front, under the knees
  let hipY = -lerp(HIP_H + bob, SIT.hip, sit);
  let hipZ = SIT.back * sit;
  for (let f of [right, left]) {
    f.rel = lerp(f.rel, SIT.foot - SIT.back, sit);
    f.lift *= 1 - sit;
    f.pitch *= 1 - sit;
  }

  noStroke();
  push();
  translate(x + sway, 0, z);
  rotateY(heading);

  drawLeg(1, hipY, hipZ, pelvis, right);
  drawLeg(-1, hipY, hipZ, pelvis, left);

  // Upper body. It was modelled with the hips at y = -8.4, so after moving
  // the origin to the hips we shift it back by 8.4
  push();
  translate(0, hipY, hipZ);
  rotateX(0.05 * walk);          // leans forward a little while walking
  rotateZ(-sway * 0.1);
  push();
  rotateY(pelvis * 0.8);         // the coat skirt turns with the hips
  translate(0, -2.8, 0);         // when she sits, the skirt folds forward at the belt
  rotateX(-1.0 * sit);           // and rests over her thighs
  translate(0, 2.8, 0);
  translate(0, 8.4, 0);
  scale(BODY_W, 1, BODY_W);
  drawCoatSkirt(c, walk);
  pop();
  rotateY(-pelvis * 0.5);        // shoulders turn the other way, like real walking
  translate(0, 8.4, 0);
  scale(BODY_W, 1, BODY_W);
  drawUpperBody(c, walk, sway, look, sit);
  pop();

  pop();
}

function drawLeg(side, hipY, hipZ, pelvis, foot) {
  // Hip joint, turned a bit with the pelvis (and moved back when she sits)
  let hx = side * 1.3;
  let hz = -side * 1.3 * sin(pelvis) + hipZ;

  // Vector from the hip to where the ankle must go (side view: y down, z back)
  let dy = -(ANKLE_H + foot.lift) - hipY;
  let dz = -foot.rel - hz;
  let d = constrain(Math.hypot(dy, dz), 0.5, (THIGH + SHIN) * 0.999);

  // Law of cosines: the triangle hip-knee-ankle has sides THIGH, SHIN and d
  let dir = atan2(dz, dy);  // angle of the hip→ankle line (0 = straight down)
  let atHip = acos(constrain((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
  let atKnee = acos(constrain((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  let thigh = dir - atHip;  // minus: the knee points forward
  let knee = PI - atKnee;   // how much the knee bends

  push();
  translate(hx, hipY, hz);
  rotateX(thigh);
  fill(...JEANS);
  boxAt(0, THIGH / 2, 0, 2.1, THIGH + 0.5, 2.2);
  translate(0, THIGH, 0);
  rotateX(knee);
  boxAt(0, SHIN / 2, 0, 1.9, SHIN + 0.3, 2.0);
  translate(0, SHIN, 0);
  rotateX(-(thigh + knee) + foot.pitch); // undo the leg rotation, then tilt the foot
  fill(245, 242, 236);
  boxAt(0, 0.25, -0.5, 2.1, 0.8, 3.3);   // white sneaker
  fill(70, 70, 76);
  boxAt(0, 0.62, -0.5, 2.2, 0.22, 3.4);  // sole
  pop();
}

// Lower half of the coat, from the belt to the hem. It flares a bit and
// swings behind the legs
function drawCoatSkirt(c, walk) {
  push();
  translate(0, -7.2, 0);
  rotateX(0.05 * sin(TWO_PI * 2 * c - 1.2) * walk);
  scale(1, 1, 0.62);
  taper(3.45, 3.05, 4.1, 8, COAT);
  pop();
  fill(...COAT_DARK);
  boxAt(0, -8.2, 2.05, 0.25, 2, 0.1);  // back slit of the coat
}

function drawUpperBody(c, walk, sway, look, sit) {
  push();
  translate(0, -11.2, 0);
  scale(1, 1, 0.62);
  taper(3.05, 2.7, 4.7, 8, COAT);
  pop();
  fill(...COAT);
  push(); translate(0, -15.6, 0); ellipsoid(3.5, 1.3, 1.8, 10, 6); pop(); // shoulders
  fill(...COAT_DARK);
  boxAt(0, -11.2, 0, 6.3, 0.6, 3.95);  // belt

  // Arms swing opposite to the leg on the same side
  for (let side of [1, -1]) {
    let a = TWO_PI * (c - (side === 1 ? 0 : 0.5)) - 0.3;
    let swing = 0.36 * cos(a) * walk;
    let elbow = -0.25 - 0.3 * max(0, -cos(a)) * walk;
    // seated: upper arm hanging, forearm forward, hands resting on the thighs
    drawArm(side, lerp(swing, SEATED_ARM.shoulder, sit), lerp(elbow, SEATED_ARM.elbow, sit));
  }

  fill(...SKIN);
  push(); translate(0, -17.2, 0); cylinder(0.8, 1.8, 8, 1); pop(); // neck

  drawBackpack(c, walk);
  drawScarf();

  // Head and hair turn together when she looks around. The head stays
  // level while the body rocks, like real heads do
  push();
  translate(0, -19, 0);
  scale(HEAD / BODY_W, HEAD, HEAD / BODY_W); // undo the body slimming, then shrink the head evenly
  rotateZ(sway * 0.1);
  rotateY(look);
  drawFace();
  drawHair(c, walk);
  pop();
}

function drawArm(side, swing, elbow) {
  push();
  translate(side * 3.45, -15.5, 0);  // shoulder joint
  rotateZ(side * 0.09);              // slightly away from the body
  rotateX(swing);                    // positive = backward
  fill(...COAT);
  push(); translate(0, 1.8, 0); cylinder(0.8, 3.8, 8, 1); pop();

  translate(0, 3.6, 0);              // elbow joint
  rotateX(elbow);
  push(); translate(0, 1.6, 0); cylinder(0.72, 3.4, 8, 1); pop();
  fill(...COAT_DARK);
  push(); translate(0, 3.2, 0); cylinder(0.78, 0.5, 8, 1); pop(); // cuff
  fill(...SKIN);
  push(); translate(0, 3.9, 0); ellipsoid(0.62, 0.8, 0.5, 8, 6); pop(); // hand
  pop();
}

// Sits low on the back so the hair can fall over its top
// Sits between the shoulder blades, hanging from two straps over the shoulders
function drawBackpack(c, walk) {
  let y = -12.8; // middle of the backpack
  fill(...PACK);
  boxAt(0, y, 2.85, 4.8, 5.2, 2.2);
  push(); translate(0, y - 2.6, 2.85); ellipsoid(2.3, 0.45, 1.05, 10, 6); pop(); // rounded top
  fill(...PACK_DARK);
  boxAt(0, y - 1.8, 3.98, 4.9, 1.6, 0.12);  // flap
  boxAt(0, y + 1.1, 4.15, 3.4, 2.2, 0.5);   // front pocket
  for (let s of [-1, 1]) {                  // straps: over the shoulder and down the chest
    beam([s * 1.6, y - 2.4, 1.8], [s * 1.75, -16.6, 0.2], 0.55);
    beam([s * 1.75, -16.6, 0.2], [s * 1.9, -12.4, -1.95], 0.55);
  }
  fill(60, 50, 40);
  boxAt(0, y, 4.42, 3.0, 0.12, 0.05);       // zipper
  fill(150, 200, 220);
  push(); translate(2.7, y + 0.4, 2.8); cylinder(0.55, 2.4, 8, 1); pop(); // water bottle

  // Omamori charm hanging from the backpack. It swings a moment after the
  // body bounces (the -1.4 is that delay)
  let p = TWO_PI * 2 * c - 1.4;
  push();
  translate(-1.8, -10.3, 4.1);
  rotateZ(sin(p * 0.5) * 0.35 * walk);
  rotateX(0.15 + sin(p) * 0.25 * walk);
  fill(240, 230, 210);
  boxAt(0, 0.6, 0, 0.08, 1.2, 0.08); // string
  fill(200, 40, 50);
  boxAt(0, 1.7, 0, 0.8, 1.1, 0.2);   // little pouch
  fill(230, 190, 80);
  boxAt(0, 1.5, 0.12, 0.5, 0.15, 0.05); // gold embroidery
  pop();
}

function drawScarf() {
  fill(178, 60, 50);
  push();
  translate(0, -16.9, 0);
  rotateX(HALF_PI);
  torus(1.5, 0.7, 12, 6);
  pop();
}

// Only visible when the camera goes around her
function drawFace() {
  fill(...SKIN);
  push(); translate(0, 0.45, -0.6); ellipsoid(1.95, 2.35, 1.95, 12, 8); pop();
  push(); translate(0, 0.95, -2.5); ellipsoid(0.28, 0.42, 0.3, 6, 4); pop(); // nose
  fill(40, 30, 30);
  for (let s of [-1, 1]) boxAt(s * 0.75, 0.3, -2.25, 0.36, 0.24, 0.2);    // eyes
  fill(196, 110, 100);
  boxAt(0, 1.75, -2.2, 0.7, 0.14, 0.2);                                    // mouth
}

// Loose hair, drawn relative to the center of the head
function drawHair(c, walk) {
  fill(...HAIR);
  push(); translate(0, -0.35, 0.45); ellipsoid(2.45, 2.5, 2.4, 14, 10); pop(); // top of the head
  push(); translate(0, -1.2, -1.15); ellipsoid(2.2, 1.15, 1.45, 10, 6); pop(); // bangs
  push(); translate(0, 1.8, 1.3); ellipsoid(2.7, 3.3, 1.5, 12, 8); pop();      // volume at the nape

  // Strands. Each one has two parts, like a bent arm:
  //  - the upper part goes from the head back and down to a "bend" point just
  //    above and behind the top of the backpack
  //  - the lower part hangs from there over the back of the backpack
  // The bend point is given in body measures (BEND_Y, BEND_Z) and converted to
  // head units by dividing by HEAD, since the head is drawn scaled.
  // The lower part only ever swings outward (away from the backpack), so the
  // hair moves with the walk without going through it.
  let bendY = (BEND_Y + 19) / HEAD; // the head center is at y = -19
  let bendZ = BEND_Z / HEAD;
  for (let k = 0; k < 13; k++) {
    let u = map(k, 0, 12, -1, 1);                        // -1 = left edge, 1 = right edge
    let total = (7.2 - abs(u) * 0.8 + sin(k * 2.3) * 0.5) / HEAD; // uneven ends look natural
    let swing = (0.5 + 0.5 * sin(TWO_PI * 2 * c - 1.2 + k * 0.5)) * walk; // 0..1, a moment after the bounce
    let side = sin(TWO_PI * c - 1.0) * 0.05 * walk;      // follows the side-to-side sway
    let rx = u * 2.2, ry = -0.6 + abs(u) * 0.8, rz = 0.9 + (1 - u * u) * 0.9; // root on the head

    let dy = bendY - ry, dz = bendZ - rz;
    let upper = Math.hypot(dy, dz);
    let tilt = atan2(dz, dy);                            // angle that reaches the bend point
    let hang = 0.08 + 0.08 * swing;                      // lower part: always tipped outward
    let lower = max(1, total - upper);

    push();
    translate(rx, ry, rz);
    rotateZ(u * 0.2 + side);                             // open toward the shoulders
    rotateX(tilt);
    fill(...(k % 4 === 1 ? HAIR_LIGHT : HAIR));
    boxAt(0, upper / 2, 0, 1.05, upper + 0.4, 0.75);
    translate(0, upper, 0);
    rotateX(hang - tilt);                                // from here the angle is "hang" in the world
    boxAt(0, lower / 2, 0, 0.8, lower, 0.6);
    pop();
  }
}

// ---------- People in the streets ----------
// Each one has a lane (x), a direction and a speed. Their z position wraps
// around a window that follows the traveler, so the street never empties.

function makeWalkers(n, opt) {
  let arr = [];
  for (let k = 0; k < n; k++) {
    let lane = random(opt.lanes);
    arr.push({
      x: random([-1, 1]) * random(lane[0], lane[1]),
      z: random(-420, 0),
      dir: random() < 0.55 ? 1 : -1,  // 1 comes toward the camera, -1 goes away
      speed: random(7, 12),
      h: random(1.0, 1.22),  // the model is 20.4 units tall: 1.45 to 1.80 m
      col: random(opt.palette),
      col2: random(opt.palette),
      hair: random([[30, 24, 22], [60, 44, 36], [20, 20, 24], [120, 110, 100]]),
      umbrella: opt.umbrellas && random() < 0.3,
      kimono: opt.kimono,
      phase: random(1),
    });
  }
  return arr;
}

function drawWalkers(list, z, t, zMin, zMax) {
  noStroke();
  for (let p of list) {
    let wz = p.z + p.dir * p.speed * t;
    let zz = z + 100 - posMod(z + 100 - wz, 420);
    if (zz < zMin || zz > zMax) continue;
    if (Math.hypot(p.x - eyeNow[0], zz - eyeNow[2]) < 20) continue; // too close to the lens
    drawPerson(p, zz, p.speed * t);
  }
}

function drawPerson(p, z, walked) {
  let sw = sin(TWO_PI * (walked / 12 + p.phase)) * (p.kimono ? 0.25 : 0.45);
  push();
  translate(p.x, 0, z);
  if (p.dir > 0) rotateY(PI);  // facing the camera
  scale(p.h);
  if (p.kimono) {
    fill(...p.col);
    push(); translate(0, -8.3, 0); cylinder(1.9, 16.6, 10, 1); pop();   // kimono
    fill(...p.col2);
    push(); translate(0, -11, 0); cylinder(2.0, 2.2, 10, 1); pop();     // obi
    boxAt(0, -11, 2.0, 2.4, 1.6, 1.2);                                  // obi bow
    fill(...p.col);
    for (let s of [-1, 1]) {
      push(); translate(s * 2.3, -16, 0); rotateX(sw * s); boxAt(0, 2.4, 0, 1.3, 5, 2.2); pop(); // wide sleeves
    }
    fill(...SKIN);
    push(); translate(0, -17, 0); cylinder(0.6, 1.4, 6, 1); pop();      // neck
  } else {
    fill(...p.col2);
    for (let s of [-1, 1]) {
      push(); translate(s * 0.9, -8.6, 0); rotateX(sw * s); boxAt(0, 4.3, 0, 1.4, 8.6, 1.5); pop(); // legs
    }
    fill(...p.col);
    boxAt(0, -12.6, 0, 4.2, 8, 2.4);                                    // coat
    for (let s of [-1, 1]) {
      push(); translate(s * 2.5, -16, 0); rotateX(-sw * s); boxAt(0, 3, 0, 1, 6, 1.1); pop(); // arms
    }
  }
  fill(...SKIN);
  push(); translate(0, -18.2, 0); sphere(1.55, 8, 6); pop();
  fill(...p.hair);
  push(); translate(0, -18.75, 0.35); sphere(1.65, 8, 6); pop();
  fill(30, 24, 22);
  boxAt(-0.55, -18.3, -1.45, 0.3, 0.2, 0.2);                          // eyes (seen when they face us)
  boxAt(0.55, -18.3, -1.45, 0.3, 0.2, 0.2);
  if (p.kimono) {
    push(); translate(0, -20.3, 0.8); sphere(1, 6, 4); pop();          // hair bun
  }
  if (p.umbrella) {
    // Clear vinyl umbrella (the classic Tokyo convenience-store one), held over the head
    let ux = 0.9, uz = -0.3;
    fill(70, 70, 80);
    beam([2.1, -13.5, -0.4], [ux, -26.6, uz], 0.18);                  // shaft, from the hand to the top
    boxAt(2.2, -13.2, -0.4, 0.5, 0.25, 0.25);                          // handle
    for (let r = 0; r < 8; r++) {                                       // ribs
      let a = (r / 8) * TWO_PI;
      beam([ux, -26.6, uz], [ux + cos(a) * 7, -23.8, uz + sin(a) * 7], 0.1);
    }
    fill(230, 238, 248, 110);
    push();
    translate(ux, -25.2, uz);
    rotateX(PI);              // p5's cone points down; flip it so the tip is on top
    cone(7.1, 2.8, 16, 1, false);
    pop();
  }
  pop();
}

// ---------- Falling leaves ----------

function makeLeaves(n, palette) {
  let arr = [];
  for (let k = 0; k < n; k++) {
    arr.push({
      x: random(-40, 40), y: random(70), z: random(220),
      fall: random(2.5, 5), sway: random(0.6, 1.4), spin: random(1, 3),
      phase: random(TWO_PI), size: random(0.6, 1.1), col: random(palette),
    });
  }
  return arr;
}

function drawParticles(city, z, t) {
  if (!city.particles) return;
  noStroke();
  for (let p of city.particles) {
    // Each leaf stays fixed in the world; once it is behind the camera
    // it reappears 220 units ahead (wrap with a positive modulo)
    let zz = z + 80 - posMod(z + 80 - p.z, 220);
    let y = -70 + posMod(p.y + t * p.fall, 70);
    let x = p.x + sin(t * p.sway + p.phase) * 2;
    if (Math.hypot(x - eyeNow[0], y - eyeNow[1], zz - eyeNow[2]) < 9) continue; // would be a big blur on the lens
    push();
    translate(x, y, zz);
    rotateX(t * p.spin + p.phase);
    rotateY(t * p.spin * 0.7);
    fill(...p.col);
    plane(p.size, p.size * 0.7);
    pop();
  }
}

// ============================================================
// Cities
// Each city has: name, kanji, sky settings for the shader, camera shots,
// lights(), and draw(z, t) where z is the traveler position.
//
// Performance: everything that never moves is "baked" once with
// buildGeometry into a few big shapes. Drawing one big shape is much faster
// than drawing a thousand small ones, and that keeps the transitions smooth
// (two cities are drawn at the same time while they blend).
// ============================================================

// ---------- Tokyo: neon street at night, Tokyo Tower at the end ----------

function makeTokyo() {
  randomSeed(23);
  // The street was modelled 3.5 times smaller than real life, so the whole
  // city is drawn inside scale(S). Numbers inside it are in those small "local"
  // units (1 local = 3.5 world). The traveler and the people are drawn outside.
  const S = 3.5;
  const RAIL_Z = -110;     // an elevated train line crosses the street here (local)
  const TOWER_Z = -1150;

  let facades = [];
  for (let k = 0; k < 6; k++) {
    facades.push(makeFacade([random(18, 34), random(18, 30), random(30, 46)], WARM_WINDOWS, random(0.25, 0.5)));
  }
  let signTex = TOKYO_WORDS.map((w, k) => makeSign(w, NEON[k % NEON.length]));
  let archTex = makeBanner('ネオン通り', NEON[0]);

  let buildings = [], signs = [], crossings = [], screens = [];
  for (let side of [-1, 1]) {
    let bz = 60;
    while (bz > -600) {
      if (bz < RAIL_Z + 22 && bz > RAIL_Z - 22) { // leave room under the train line
        if (side === 1) crossings.push(RAIL_Z);
        bz = RAIL_Z - 22;
        continue;
      }
      let d = random(14, 30);
      let w = random(18, 34);
      let h = random() < 0.2 ? random(110, 170) : random(30, 100);
      let b = { x: side * (15 + w / 2), z: bz - d / 2, w, h, d, tex: floor(random(facades.length)) };
      buildings.push(b);
      for (let n = 0; n < 2; n++) {
        if (random() < 0.6) {
          let k = floor(random(signTex.length));
          let sh = 3.4 * signTex[k].ratio;
          signs.push({ x: side * 13.2, y: -(9 + sh / 2 + random(0, 26)), z: bz - random(2, d - 2), tex: k, sh });
        }
      }
      bz -= d + random(0.5, 3);
      if (random() < 0.09) {          // a cross street, with a big screen on the next corner
        bz -= 16;
        if (side === 1) crossings.push(bz + 8);
        screens.push({ x: side * 28, y: -random(30, 46), z: bz - 0.5, w: 18, h: 11, col: random(NEON), col2: random(NEON), speed: random(0.6, 1.5) });
      }
    }
  }
  let skyline = [];
  for (let k = 0; k < 120; k++) {
    let w = random(25, 60);
    skyline.push({ x: random([-1, 1]) * random(60, 420), z: random(-100, -1700), w, d: w, h: random(60, 260), tex: floor(random(facades.length)) });
  }

  let world = bake(() => {
    groundPlane(0, 0, -600, 4000, 3000, [16, 16, 22]);
    groundPlane(-0.03, 0, -600, 30, 3000, [44, 42, 52]); // sidewalks
    groundPlane(-0.06, 0, -600, 20, 3000, [28, 28, 36]); // pedestrian street
    fill(200, 200, 210);
    for (let cz of crossings) {
      for (let x = -9; x <= 9; x += 1.4) boxAt(x, -0.12, cz, 0.7, 0.05, 6); // crosswalk
    }
    // Ground floor shops: a lit window and a colored awning on every building
    for (let b of buildings) {
      let side = b.x > 0 ? -1 : 1;
      let fx = b.x + side * (b.w / 2 + 0.4);
      push();
      translate(fx, 0, b.z);
      rotateY(HALF_PI);
      fill(...random([[255, 236, 200], [230, 246, 255], [255, 214, 170], [255, 250, 236]]));
      push(); translate(0, -2.6, 0); plane(b.d * 0.82, 5.2); pop();   // ~3 m tall shop window
      fill(...random(NEON).map((v) => v * 0.7));
      push(); translate(0, -5.6, side * 0.4); box(b.d * 0.9, 0.5, 1); pop();
      pop();
      // Rooftop billboard on some of them
      if (random() < 0.3) {
        let col = random(NEON);
        fill(...col);
        boxAt(b.x, -b.h - 4, b.z, b.w * 0.6, 7, 1);
        fill(20, 20, 26);
        boxAt(b.x, -b.h - 0.4, b.z, b.w * 0.5, 0.8, 0.8);
      }
    }
    // Vending machines along the walls
    for (let k = 0; k < 30; k++) {
      let side = random([-1, 1]);
      let vz = random(40, -300);
      if (abs(vz - RAIL_Z) < 25) continue;
      let n = floor(random(1, 4));
      for (let m = 0; m < n; m++) vendingMachine(side * 13.4, vz - (m * 1.05 * M) / S, side, S);
      if (random() < 0.6) recycleBins(side * 14, vz - (n * 1.05 * M) / S + 0.3, side, S);
    }
    // Street lamps
    for (let k = 3; k > -20; k--) {
      for (let side of [-1, 1]) {
        fill(30, 30, 36);
        push(); translate(side * 11, -6, k * 24); cylinder(0.25, 12, 6, 1); pop();
        fill(255, 226, 170);
        boxAt(side * 10.5, -12.2, k * 24, 1.2, 0.35, 0.6);
      }
    }
    // Utility poles with sagging wires, very Tokyo
    for (let side of [-1, 1]) {
      let prev = null;
      for (let k = 2; k > -16; k--) {
        let pz = k * 36 + side * 9;
        if (abs(pz - RAIL_Z) < 20) {
          prev = null;
          continue;
        }
        let px = side * 14.2;
        fill(70, 70, 76);
        push(); translate(px, -15, pz); cylinder(0.45, 30, 6, 1); pop();
        fill(50, 50, 56);
        boxAt(px, -26, pz, 3.6, 0.3, 0.3);
        boxAt(px, -23, pz, 2.6, 0.3, 0.3);
        push(); translate(px - side * 0.9, -20, pz); cylinder(0.8, 2.2, 8, 1); pop(); // transformer
        if (prev) {
          for (let [wx, wy] of [[-1.6, -26], [1.6, -26], [0, -23]]) {
            sagWire([px + wx, wy, prev], [px + wx, wy, pz], 1.6, [26, 26, 30]);
          }
        }
        prev = pz;
      }
    }
    // Neon arch over the entrance of the street
    fill(36, 34, 44);
    for (let s of [-1, 1]) {
      push(); translate(s * 12.5, -17, -40); cylinder(0.7, 34, 8, 1); pop();
    }
    boxAt(0, -35, -40, 27, 1.2, 1.2);
    fill(...NEON[0]);
    boxAt(0, -33.6, -40, 26, 0.3, 0.5);
    boxAt(0, -42.6, -40, 26, 0.3, 0.5);
    // Elevated train line, about 9 m above the street
    fill(92, 92, 100);
    boxAt(0, -38, RAIL_Z, 1400, 4, 14);
    fill(70, 70, 78);
    boxAt(0, -41, RAIL_Z - 6.5, 1400, 2, 1);
    boxAt(0, -41, RAIL_Z + 6.5, 1400, 2, 1);
    for (let x = -480; x <= 480; x += 40) {
      if (abs(x) < 16) continue;
      boxAt(x, -18, RAIL_Z, 4, 36, 6);
    }
    fill(255, 230, 180);
    for (let x = -300; x <= 300; x += 8) boxAt(x, -35.8, RAIL_Z + 7.1, 1.6, 0.4, 0.3); // lights under the deck
    push();
    translate(0, 0, TOWER_Z);
    scale(1.6);
    drawTokyoTower(0, 0);
    pop();
  });

  let street = bakeBuildings(buildings, facades, (3.5 * M) / S); // floors 3.5 m tall
  let far = bakeBuildings(skyline, facades, null);
  let signGroups = bakeByTexture(signs, signTex, (s) => {
    push();
    translate(s.x, s.y, s.z);
    plane(3.4, s.sh);
    pop();
  });
  // A 20 m train car (sizes in meters, turned into local units)
  let k = M / S;
  let trainCar = bake(() => {
    fill(206, 210, 214);
    box(19.6 * k, 3.6 * k, 2.9 * k);
    fill(70, 160, 80);
    boxAt(0, 0.9 * k, 0, 19.7 * k, 0.4 * k, 2.95 * k);   // green stripe
    fill(255, 236, 190);
    for (let w = -4; w <= 4; w++) boxAt(w * 2 * k, -0.4 * k, 0, 1.2 * k, 1 * k, 3 * k); // lit windows
  });
  let walkers = makeWalkers(45, { lanes: [[7, 32]], palette: CITY_CLOTHES, umbrellas: true });

  return {
    name: 'Tokyo', kanji: '東京',
    room: [-40, 40],     // the free camera stays between the buildings
    sky: { top: [0.02, 0.03, 0.10], hor: [0.30, 0.15, 0.36], sunCol: [0.55, 0.6, 0.75], sunPos: [0.82, 0.83], fog: 0.0003, stars: 1, clouds: 0 },
    particles: null,
    shots: [[0, 'wide'], [2.5, 'wide'], [6.5, 'follow'], [8, 'follow'], [10.5, 'low'], [12.5, 'low'], [15, 'rear34'], [17.5, 'rear34'], [-FADE, 'follow']],

    lights() {
      ambientLight(70, 60, 95);
      directionalLight(255, 110, 200, 0.7, 0.3, -0.6);  // pink neon from the left
      directionalLight(80, 200, 255, -0.7, 0.2, -0.5);  // cyan neon from the right
    },

    draw(z, t) {
      noLights(); // at night everything here "glows" with its own color
      noStroke();
      let zl = z / S; // traveler position in local units
      push();
      scale(S);
      model(world);
      drawBuildings(street);
      drawBuildings(far);
      drawTextured(signGroups);
      push();
      translate(0, -38.1, -39.3);
      texture(archTex.img);
      plane(15, 15 * archTex.ratio);
      pop();
      fill(255);

      // Big screens on the corners, with moving bands of color
      for (let sc of screens) {
        if (sc.z > zl + 40 || sc.z < zl - 300) continue;
        drawScreen(sc, t);
      }

      // The train crosses over the street near the end (25 m/s)
      let tx = posMod((25 * M / S) * (t - 16) + 900, 1800) - 900;
      for (let c = 0; c < 8; c++) {
        push();
        translate(tx - c * 20.5 * k, -40 - 1.8 * k, RAIL_Z);
        model(trainCar);
        pop();
      }

      // Blinking light on top of the tower
      fill(255, 60, 60, sin(t * 3) > 0 ? 255 : 90);
      push(); translate(0, -218 * 1.6, TOWER_Z); sphere(2.5, 8, 6); pop();
      pop();

      drawWalkers(walkers, z, t, -3000, 400);
    },
  };
}

// Japanese vending machine (jidouhanbaiki), sized in meters: 1 m wide, 1.83 m
// tall. Lit window with three shelves of drinks, red (hot) and blue (cold)
// buttons under each one, a panel for coins and cards, and the pickup slot
// at the bottom. x, z in local units; s = the city's scale.
const DRINKS = [[60, 140, 70], [90, 60, 40], [200, 40, 40], [250, 150, 40], [60, 120, 220], [240, 236, 220], [250, 210, 60], [30, 30, 34], [170, 200, 230]];

function vendingMachine(x, z, side, s) {
  let k = M / s; // one meter in local units
  let brand = random([[214, 40, 44], [40, 100, 200], [240, 240, 244], [40, 140, 80], [250, 200, 40]]);
  let f = 0.375 * k; // the front face, 0.375 m from the center

  push();
  translate(x, 0, z);
  rotateY(-side * HALF_PI); // from here on: local +z points to the street, x runs along it

  fill(...brand.map((v) => v * 0.75));
  boxAt(0, -0.915 * k, 0, 1.0 * k, 1.83 * k, 0.75 * k);          // body (the sides look darker)
  fill(...brand);
  boxAt(0, -0.915 * k, f, 1.0 * k, 1.83 * k, 0.02 * k);          // front frame in the brand color
  fill(250, 250, 252);
  boxAt(0, -1.78 * k, f + 0.01 * k, 0.9 * k, 0.07 * k, 0.02 * k); // name strip on top

  // The lit window with the drinks on display
  fill(236, 246, 255);
  boxAt(0, -1.37 * k, f + 0.01 * k, 0.88 * k, 0.7 * k, 0.02 * k);
  for (let r = 0; r < 3; r++) {
    let y = -1.62 * k + r * 0.23 * k; // middle of the row
    for (let c = 0; c < 6; c++) {
      let dx = (-0.35 + c * 0.14) * k;
      let h = random([0.12, 0.16, 0.19]) * k; // cans and bottles
      fill(...random(DRINKS));
      boxAt(dx, y + 0.08 * k - h / 2, f + 0.04 * k, 0.07 * k, h, 0.05 * k);
      fill(250);
      boxAt(dx, y + 0.08 * k - h - 0.01 * k, f + 0.04 * k, 0.04 * k, 0.02 * k, 0.04 * k); // cap
      fill(...(random() < 0.3 ? [230, 50, 50] : [50, 110, 230]));                         // hot or cold
      boxAt(dx, y + 0.1 * k, f + 0.04 * k, 0.08 * k, 0.025 * k, 0.03 * k);
    }
    fill(200, 206, 214);
    boxAt(0, y + 0.085 * k, f + 0.03 * k, 0.86 * k, 0.01 * k, 0.04 * k); // shelf
  }

  // Panel: price display, coin slot, card reader
  fill(44, 44, 50);
  boxAt(0, -0.78 * k, f + 0.01 * k, 0.88 * k, 0.4 * k, 0.02 * k);
  fill(80, 230, 120);
  boxAt(-0.25 * k, -0.9 * k, f + 0.025 * k, 0.16 * k, 0.05 * k, 0.01 * k);
  fill(170, 170, 176);
  boxAt(0.22 * k, -0.9 * k, f + 0.025 * k, 0.06 * k, 0.1 * k, 0.02 * k);
  fill(120, 190, 255);
  boxAt(0.22 * k, -0.7 * k, f + 0.025 * k, 0.12 * k, 0.08 * k, 0.01 * k);

  // Pickup slot at the bottom
  fill(20, 20, 24);
  boxAt(0, -0.27 * k, f + 0.01 * k, 0.6 * k, 0.2 * k, 0.03 * k);
  fill(150, 150, 156);
  boxAt(0, -0.32 * k, f + 0.03 * k, 0.56 * k, 0.08 * k, 0.01 * k);
  pop();
}

// Recycling bins that stand next to the machines (cans / plastic bottles)
function recycleBins(x, z, side, s) {
  let k = M / s;
  push();
  translate(x, 0, z);
  rotateY(-side * HALF_PI);
  for (let b = 0; b < 2; b++) {
    let bx = (b - 0.5) * 0.42 * k;
    fill(...(b === 0 ? [60, 110, 200] : [230, 230, 236]));
    boxAt(bx, -0.4 * k, 0, 0.38 * k, 0.8 * k, 0.38 * k);
    fill(20);
    push(); translate(bx, -0.6 * k, 0.19 * k); rotateX(HALF_PI); cylinder(0.06 * k, 0.02 * k, 10, 1); pop(); // round hole
  }
  pop();
}

// A wire hanging between two points (a sagging curve made of short pieces)
function sagWire(a, b, sag, col) {
  fill(...col);
  let n = 8;
  for (let k = 0; k < n; k++) {
    let u0 = k / n, u1 = (k + 1) / n;
    let p0 = [lerp(a[0], b[0], u0), lerp(a[1], b[1], u0) + sag * 4 * u0 * (1 - u0), lerp(a[2], b[2], u0)];
    let p1 = [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1) + sag * 4 * u1 * (1 - u1), lerp(a[2], b[2], u1)];
    beam(p0, p1, 0.12);
  }
}

// Big LED screen facing the street, colors sliding across it
function drawScreen(s, t) {
  let k = 0.7 + 0.3 * sin(t * s.speed * 2);
  push();
  translate(s.x, s.y, s.z);
  fill(s.col[0] * k, s.col[1] * k, s.col[2] * k);
  plane(s.w, s.h);
  fill(s.col2[0], s.col2[1], s.col2[2], 210);
  for (let i = 0; i < 3; i++) {
    let u = posMod(t * 0.2 * s.speed + i / 3, 1);
    push();
    translate((u - 0.5) * s.w * 0.8, 0, 0.05);
    plane(s.w * 0.12, s.h * 0.85);
    pop();
  }
  fill(255, 255, 255, 180 * k);
  push(); translate(0, s.h * 0.3, 0.08); plane(s.w * 0.55, s.h * 0.1); pop();
  fill(20, 20, 26);
  push(); translate(0, 0, -0.3); box(s.w + 1, s.h + 1, 0.4); pop();
  pop();
}

function drawTokyoTower(x, z) {
  let orange = [255, 118, 40];
  let white = [255, 225, 190];
  push();
  translate(x, 0, z);
  taper(36, 15, 70, 4, orange);
  push(); translate(0, -70, 0); taper(17, 17, 8, 4, white); pop();  // main deck
  push(); translate(0, -78, 0); taper(14, 7, 62, 4, orange); pop();
  push(); translate(0, -140, 0); taper(8, 8, 5, 4, white); pop();   // top deck
  push(); translate(0, -145, 0); taper(7, 4.5, 16, 4, orange); pop();
  push(); translate(0, -161, 0); taper(4.5, 3, 12, 4, white); pop();
  push(); translate(0, -173, 0); taper(3, 1.5, 14, 4, orange); pop();
  fill(255, 240, 220);
  push(); translate(0, -202, 0); cylinder(0.7, 30, 6, 1); pop();       // antenna
  pop();
}

// ---------- Kyoto: Fushimi Inari's torii, then an old street up to a pagoda ----------
// First half: the tunnel of a thousand red gates in the forest.
// Second half: a stone street of wooden machiya houses (like Ninenzaka),
// with people in kimono, ending at the Yasaka pagoda.

function makeKyoto(info) {
  randomSeed(11);
  const TUNNEL_END = -175;
  const STREET = -215;
  const PAGODA_Z = -1050;
  const HOUSE = 5.5;   // the houses are modelled small and scaled up to real size (~7 m tall)
  const FRONT = 30;    // house fronts, so the street is about 4 m wide

  let world = bake(() => {
    groundPlane(0, 0, -1500, 9000, 9000, [74, 92, 56]);
    groundPlane(-0.05, 0, 0, 11, 400, [150, 138, 120]);                    // path in the tunnel
    groundPlane(-0.05, 0, (TUNNEL_END + PAGODA_Z) / 2 - 15, FRONT * 2, TUNNEL_END - PAGODA_Z + 50, [128, 120, 112]); // stone street
    fill(104, 98, 92);
    for (let sz = TUNNEL_END - 20; sz > PAGODA_Z + 100; sz -= 6) boxAt(0, -0.07, sz, FRONT * 2, 0.04, 0.3); // joints between the stones
    for (let sz = TUNNEL_END - 20; sz > PAGODA_Z + 100; sz -= 12) boxAt(random(-12, 12), -0.08, sz, 0.3, 0.04, 6);

    // Distant hills of Higashiyama
    for (let k = 0; k < 14; k++) {
      fill(...random([[58, 82, 58], [72, 90, 60], [96, 70, 50], [84, 96, 92]]));
      push();
      translate(random([-1, 1]) * random(300, 1400), 0, random(-1400, -3400));
      let rx = random(350, 750);
      ellipsoid(rx, random(150, 380), rx * 0.7, 8, 5);
      pop();
    }

    // The tunnel: a gate every 4.2 units, a bit uneven in height and color, like old wood
    for (let gz = 150, k = 0; gz > TUNNEL_END; gz -= 4.2, k++) drawTorii(gz, k);
    // A bigger gate where the tunnel ends
    push(); translate(0, 0, TUNNEL_END - 28); scale(2.2); drawTorii(0, 99); pop();

    // Stone foxes (kitsune), the messengers of Inari, with red bibs
    for (let fz of [60, -70, TUNNEL_END - 14]) {
      for (let s of [-1, 1]) kitsune(s * 15, fz, s);
    }
    for (let k = 4; k * 40 > TUNNEL_END; k--) {
      stoneLantern(k % 2 === 0 ? -14 : 14, k * 40 - 3);
    }

    // Forest around the tunnel: maples (6-10 m) and tall cedars (20-30 m),
    // their crowns making a roof over the gates
    for (let k = 0; k < 170; k++) {
      let tz = random(250, TUNNEL_END - 40);
      let cedar = random() < 0.25;
      let tr = {
        x: random([-1, 1]) * random(cedar ? 140 : 26, 260), z: tz,
        s: cedar ? random(9, 14) : random(4.5, 6), cols: [random(MAPLE), random(MAPLE), random(MAPLE)],
      };
      if (tz < -40 && abs(tr.x) < 80) continue; // room for the camera to rise near the end of the tunnel
      if (cedar) drawCedar(tr);
      else drawRoundTree(tr);
    }

    // The street: two rows of machiya houses
    for (let side of [-1, 1]) {
      let hz = STREET;
      while (hz > PAGODA_Z + 220) {
        let w = random(10, 15);
        let D = random(12, 16);
        push();
        translate(side * (FRONT + (D * HOUSE) / 2), 0, hz - (w * HOUSE) / 2);
        if (side > 0) rotateY(PI); // the front always faces the street
        scale(HOUSE);
        machiya(w, D);
        pop();
        hz -= w * HOUSE + random(0.5, 3);
      }
    }
    // Maples peeking out behind the houses
    for (let k = 0; k < 60; k++) {
      let tr = { x: random([-1, 1]) * random(130, 300), z: random(STREET, PAGODA_Z - 200), s: random(5, 8), cols: [random(MAPLE), random(MAPLE), random(GINKGO)] };
      drawRoundTree(tr);
    }

    // Yasaka pagoda, at the top of the street
    fill(150, 144, 132);
    // Yasaka pagoda: 46 m tall in real life, here about 40 m
    for (let k = 0; k < 6; k++) boxAt(0, -1.2 - k * 2.4, PAGODA_Z + 190 - k * 6, 160, 2.4, 6); // stone steps
    push();
    translate(0, -14, PAGODA_Z);
    scale(6);
    drawPagoda(0, 0);
    pop();
  });

  let walkers = makeWalkers(26, { lanes: [[6, 26]], palette: KIMONO, kimono: true });

  return {
    name: 'Kyoto', kanji: '京都',
    room: [-26, 26],
    sky: { top: [0.42, 0.52, 0.72], hor: [1.0, 0.84, 0.66], sunCol: [1.0, 0.76, 0.48], sunPos: [0.6, 0.64], fog: 0.002, stars: 0, clouds: 0.45 },
    particles: makeLeaves(200, MAPLE),
    shots: [[0, 'follow'], [1.5, 'follow'], [4.5, 'low'], [8, 'low'], [10.5, 'follow'], [13, 'crane'], [16.5, 'crane'], [-FADE, 'follow']],

    lights() {
      ambientLight(135, 118, 108);
      directionalLight(255, 214, 170, -0.35, 0.6, -0.7);
      directionalLight(80, 80, 120, 0.5, 0.3, 0.6);
    },

    draw(z, t) {
      noStroke();
      model(world);
      drawWalkers(walkers, z, t, PAGODA_Z + 220, STREET + 5);
    },
  };
}

// The lower beam must clear the traveler's head (top of the head is at y = -22.9)
function drawTorii(gz, k) {
  let h = 28.5 + noise(k * 0.37) * 2.5;      // small variation from gate to gate
  let px = 6.4;                              // pillar distance from the center
  let gateCol = lerpColorArr(VERMILION, [176, 56, 30], noise(k * 0.71 + 5)); // some gates are older
  push();
  translate(0, 0, gz);
  for (let s of [-1, 1]) {
    fill(...gateCol);
    push(); translate(s * px, -h / 2, 0); cylinder(0.85, h, 12, 1); pop();
    fill(25);
    push(); translate(s * px, -1.2, 0); cylinder(1.0, 2.4, 12, 1); pop(); // black base
    fill(30, 24, 22);                                                       // donor's name, written in black
    boxAt(s * px, -h * 0.55, 0.86, 0.5, h * 0.4, 0.05);
  }
  fill(...gateCol);
  boxAt(0, -h + 3.4, 0, 15.4, 0.9, 0.9);  // lower beam (nuki)
  boxAt(0, -h - 0.2, 0, 15.2, 1.1, 1.3);  // upper beam
  fill(28);
  boxAt(0, -h - 1.2, 0, 15.6, 1.1, 1.8);  // black top (kasagi)
  for (let s of [-1, 1]) {
    push();
    translate(s * 8.8, -h - 1.5, 0);
    rotateZ(s * -0.18); // ends curve upward
    box(3, 1.1, 1.8);
    pop();
  }
  pop();
}

// Stone fox on a pedestal, sitting up, tail raised
function kitsune(x, z, side) {
  let stone = [176, 172, 160];
  push();
  translate(x, 0, z);
  rotateY(-side * 0.5);    // turned toward the path
  scale(2.5);              // about 1.9 m tall with the pedestal
  fill(130, 126, 118);
  boxAt(0, -2, 0, 3.4, 4, 3.4);                                    // pedestal
  fill(...stone);
  push(); translate(0, -6.4, 0.3); ellipsoid(1.3, 2.3, 1.4, 8, 6); pop();    // body
  push(); translate(0, -9.2, -0.4); ellipsoid(0.9, 0.95, 1.1, 8, 6); pop();  // head
  push(); translate(0, -9, -1.5); ellipsoid(0.45, 0.4, 0.8, 6, 4); pop();    // snout
  for (let s of [-1, 1]) {
    push(); translate(s * 0.55, -10.3, -0.3); rotateZ(s * 0.25); box(0.4, 1.2, 0.5); pop(); // ears
  }
  push(); translate(0, -6, 1.7); rotateX(-0.5); ellipsoid(0.6, 2.4, 0.6, 6, 4); pop(); // tail
  fill(200, 40, 40);
  push(); translate(0, -7.9, -0.45); rotateX(0.4); box(1.8, 1.3, 0.2); pop(); // red bib
  pop();
}

// Old Kyoto townhouse, front facing +x: dark wood lattice downstairs,
// white plaster and slatted windows upstairs, tile roofs
function machiya(w, D) {
  let wood = [70, 48, 36];
  let woodLight = [116, 80, 56];
  let plaster = [228, 218, 200];
  let tile = [62, 64, 70];
  fill(...wood);
  boxAt(0, -3.75, 0, D, 7.5, w);                                  // ground floor
  fill(...woodLight);
  for (let s = -w / 2 + 0.8; s < w / 2 - 0.6; s += 0.55) boxAt(D / 2 + 0.15, -3.6, s, 0.25, 5.6, 0.22); // lattice
  let door = random(-w / 4, w / 4);
  fill(...random([[40, 52, 110], [150, 40, 40], [228, 220, 200], [60, 90, 70]]));
  boxAt(D / 2 + 0.4, -5.1, door, 0.1, 2.4, 3);                    // noren curtain at the door
  fill(...tile);
  push(); translate(D / 2 + 1.1, -7.9, 0); rotateZ(-0.38); box(3.2, 0.4, w + 0.4); pop(); // lower roof
  fill(...plaster);
  boxAt(-0.8, -10.6, 0, D - 1.6, 5.6, w - 0.2);                   // upper floor
  fill(...wood);
  for (let s = -w / 3; s <= w / 3; s += 0.6) boxAt(D / 2 - 0.7, -10.5, s, 0.2, 2.2, 0.25); // slatted window
  boxAt(D / 2 - 0.75, -9.3, 0, 0.3, 0.3, w * 0.7);
  boxAt(D / 2 - 0.75, -11.7, 0, 0.3, 0.3, w * 0.7);
  fill(...tile);
  push(); translate(-0.8, -13.3, 0); rotateY(HALF_PI); hipRoof(w + 1.2, D + 1.6, 3.6); pop();
  if (random() < 0.6) {                                           // red paper lantern by the door
    fill(214, 52, 40);
    push(); translate(D / 2 + 1.4, -6.2, door + 2.2); ellipsoid(0.7, 1, 0.7, 8, 6); pop();
    fill(30);
    boxAt(D / 2 + 1.4, -7.2, door + 2.2, 0.8, 0.2, 0.8);
  }
  if (random() < 0.5) {                                           // potted plants
    fill(120, 90, 70);
    boxAt(D / 2 + 0.8, -0.5, -w / 2 + 1.2, 1, 1, 1);
    fill(...random(LEAFY));
    push(); translate(D / 2 + 0.8, -1.6, -w / 2 + 1.2); sphere(1, 6, 4); pop();
  }
}

// ---------- Tokyo/Kyoto/Nara share: stone lanterns, trees, pagodas ----------

// Stone lantern (toro), about 2 m tall: modelled at 1:2.4 and scaled up
function stoneLantern(x, z, moss) {
  let stone = [150, 146, 136];
  push();
  translate(x, 0, z);
  scale(2.4);
  fill(...stone);
  boxAt(0, -0.6, 0, 2.2, 1.2, 2.2);
  push(); translate(0, -3.2, 0); cylinder(0.45, 4.2, 8, 1); pop();
  boxAt(0, -5.5, 0, 2.2, 0.6, 2.2);
  fill(255, 214, 140);
  boxAt(0, -6.6, 0, 1.4, 1.6, 1.4); // the light
  fill(...(moss ? [104, 118, 76] : stone));
  push(); translate(0, -7.4, 0); hipRoof(3, 3, 1.5); pop();
  fill(...stone);
  push(); translate(0, -9.1, 0); sphere(0.45, 6, 4); pop();
  pop();
}

function drawRoundTree(tr) {
  push();
  translate(tr.x, 0, tr.z);
  scale(tr.s);
  fill(70, 48, 38);
  push(); translate(0, -5, 0); cylinder(0.7, 10, 6, 1); pop();
  fill(...tr.cols[0]);
  push(); translate(0, -13, 0); sphere(6, 7, 5); pop();
  fill(...tr.cols[1]);
  push(); translate(3.5, -11, 1.5); sphere(4.2, 6, 4); pop();
  fill(...tr.cols[2]);
  push(); translate(-3.2, -11.5, -1.2); sphere(4.6, 6, 4); pop();
  pop();
}

function drawCedar(tr) {
  let needles = [44, 74, 52]; // not "green": that name belongs to p5
  push();
  translate(tr.x, 0, tr.z);
  scale(tr.s);
  fill(70, 48, 38);
  push(); translate(0, -4, 0); cylinder(0.6, 8, 6, 1); pop();
  push(); translate(0, -5, 0); taper(6, 0, 14, 7, needles); pop();
  push(); translate(0, -11, 0); taper(4.8, 0, 12, 7, needles); pop();
  push(); translate(0, -17, 0); taper(3.4, 0, 10, 7, needles); pop();
  pop();
}

function drawPagoda(px, pz) {
  push();
  translate(px, 0, pz);
  fill(160, 154, 140);
  boxAt(0, -1.5, 0, 30, 3, 30);
  for (let i = 0; i < 5; i++) {
    let w = 18 - i * 2.4;
    let y0 = -3 - i * 11;
    fill(84, 56, 42);
    boxAt(0, y0 - 4, 0, w, 8, w);
    fill(240, 232, 214);
    boxAt(0, y0 - 4, 0, w + 0.1, 1.4, w + 0.1); // white band under each roof
    fill(58, 60, 62);
    push(); translate(0, y0 - 8, 0); hipRoof(w + 11, w + 11, 3.6); pop();
  }
  fill(190, 150, 70);
  push(); translate(0, -67, 0); cylinder(0.5, 22, 8, 1); pop();
  for (let k = 0; k < 6; k++) {
    push(); translate(0, -60 - k * 2.2, 0); cylinder(1.3, 0.4, 10, 1); pop();
  }
  pop();
}

// ---------- Nara: deer park, a pond with a pagoda, the Nandaimon and Todai-ji ----------

const POND = { x0: -420, x1: -150, z0: -280, z1: -660, y: 0.8 }; // Sarusawa pond, ~20 x 27 m

function makeNara() {
  randomSeed(37);
  // Keeps a lane on the right free of trees and deer, for the side camera,
  // and keeps them out of the pond
  let free = (x, z) => abs(x) < 28 || (x > 36 && x < 100) || (x > POND.x0 - 10 && x < POND.x1 + 10 && z < POND.z0 + 10 && z > POND.z1 - 10);

  let ginkgo = [];
  while (ginkgo.length < 55) {
    // Ginkgo trees, 15-20 m tall
    let g = { x: random([-1, 1]) * random(70, 340), z: random(160, -900), s: random(6, 9), cols: [random(GINKGO), random(GINKGO), random(GINKGO)] };
    if (!free(g.x, g.z) && !free(g.x + 40, g.z) && !free(g.x - 40, g.z)) ginkgo.push(g);
  }
  let deer = [];
  while (deer.length < 24) {
    // Sika deer: shoulder about 85 cm high
    let d = { x: random([-1, 1]) * random(30, 200), z: random(40, -650), rot: random(TWO_PI), phase: random(TWO_PI), s: random(1.4, 1.85), stag: random() < 0.3 };
    if (!free(d.x, d.z)) deer.push(d);
  }
  let deerBody = bake(() => deerBodyShape());

  let world = bake(() => {
    // Grass everywhere except the pond (four pieces around it)
    let grass = [106, 138, 74];
    groundRect(-5000, POND.x0, 1500, -6000, grass);
    groundRect(POND.x1, 5000, 1500, -6000, grass);
    groundRect(POND.x0, POND.x1, 1500, POND.z0, grass);
    groundRect(POND.x0, POND.x1, POND.z1, -6000, grass);
    // Patches of lighter and darker grass, so the lawn isn't flat color
    for (let k = 0; k < 160; k++) {
      let x = random(-700, 700), z = random(150, -1400);
      if (abs(x) < 40 || (x > POND.x0 - 60 && x < POND.x1 + 60 && z < POND.z0 + 60 && z > POND.z1 - 60)) continue;
      fill(...random([[118, 150, 80], [96, 128, 68], [126, 146, 84], [90, 120, 66]]));
      push(); translate(x, -0.03, z); cylinder(random(15, 50), 0.05, 12, 1); pop();
    }
    groundPlane(-0.05, 0, -1500, 48, 6000, [196, 186, 160]); // gravel path, ~3.5 m wide
    fill(150, 146, 136);
    boxAt(-24.4, -0.2, -1500, 1, 0.4, 6000);                 // curb stones
    boxAt(24.4, -0.2, -1500, 1, 0.4, 6000);
    // Pond edge
    fill(120, 116, 106);
    boxAt((POND.x0 + POND.x1) / 2, -0.2, POND.z0, POND.x1 - POND.x0 + 2, 0.6, 1.2);
    boxAt((POND.x0 + POND.x1) / 2, -0.2, POND.z1, POND.x1 - POND.x0 + 2, 0.6, 1.2);
    boxAt(POND.x0, -0.2, (POND.z0 + POND.z1) / 2, 1.2, 0.6, POND.z0 - POND.z1);
    boxAt(POND.x1, -0.2, (POND.z0 + POND.z1) / 2, 1.2, 0.6, POND.z0 - POND.z1);

    // Mount Wakakusa and the mountains behind it
    for (let [x, z, rx, ry, col] of [
      [-1000, -3800, 1300, 420, [118, 138, 84]], [-300, -4200, 1000, 300, [106, 130, 80]],
      [950, -4300, 1500, 520, [96, 116, 104]], [1800, -3700, 950, 350, [110, 126, 110]],
      [-2000, -3500, 1250, 500, [92, 112, 110]],
    ]) {
      fill(...col);
      push(); translate(x, 0, z); ellipsoid(rx, ry, rx * 0.6, 10, 6); pop();
    }

    for (let k = 2; k * 40 > -900; k--) {
      let lz = k * 40;
      if (lz < -200 && lz > -320) continue; // no lanterns inside the gate
      stoneLantern(-32, lz, true);
      stoneLantern(32, lz, true);
    }

    // Real sizes: Nandaimon 25 m tall, Daibutsuden 57 m wide and 49 m tall.
    // These are a bit smaller, but in proportion with her
    push(); translate(0, 0, -260); scale(5); drawNandaimon(0); pop();
    push(); translate(0, 0, -1150); scale(4); drawCorridor(0); pop();
    push(); translate(0, 0, -1600); scale(4); drawDaibutsuden(0); pop();

    for (let k = 0; k < 90; k++) {
      let x = random([-1, 1]) * random(250, 1000);
      drawCedar({ x, z: random(100, -2400), s: random(10, 16) });
    }
    for (let g of ginkgo) drawRoundTree(g);
    push(); translate(-42, 0, -95); rotateY(PI); scale(3); senbeiStall(0, 0); pop();
  });

  // The pagoda and the willow are baked apart, so they can be drawn twice:
  // once normally and once upside down, as their reflection in the pond
  let byThePond = bake(() => {
    push(); translate(-290, 0, -820); scale(5); drawPagoda(0, 0); pop(); // Kofuku-ji pagoda
    for (let [wx, wz] of [[-165, -300], [-400, -600], [-190, -640]]) {
      push(); translate(wx, 0, wz); scale(6); willow(0, 0); pop();
    }
  });

  return {
    name: 'Nara', kanji: '奈良',
    room: [-300, 300],
    sky: { top: [0.38, 0.60, 0.88], hor: [0.88, 0.92, 0.92], sunCol: [1.0, 0.94, 0.80], sunPos: [0.2, 0.86], fog: 0.0005, stars: 0, clouds: 0.4 },
    particles: makeLeaves(140, GINKGO),
    shots: [[0, 'follow'], [3.5, 'side'], [7, 'side'], [10, 'wide'], [13.5, 'wide'], [17, 'follow'], [-FADE, 'follow']],

    lights() {
      ambientLight(150, 150, 145);
      directionalLight(255, 244, 220, 0.5, 0.7, -0.5);
    },

    draw(z, t) {
      noStroke();
      model(world);
      model(byThePond);
      push();
      translate(0, 2 * POND.y, 0);
      scale(1, -1, 1);
      model(byThePond);
      pop();
      for (let d of deer) drawDeer(d, t, z, deerBody);

      // Water over the reflection, see-through, drawn last
      fill(60, 96, 110, 170);
      push();
      translate((POND.x0 + POND.x1) / 2, POND.y, (POND.z0 + POND.z1) / 2);
      rotateX(HALF_PI);
      plane(POND.x1 - POND.x0, POND.z0 - POND.z1);
      pop();
      fill(255, 255, 255, 60 + 40 * sin(t * 1.3));     // a soft glint moving on the water
      push();
      translate(-285 + sin(t * 0.4) * 40, POND.y - 0.05, -470);
      rotateX(HALF_PI);
      plane(60, 2);
      pop();
    },
  };
}

// Weeping willow: a trunk and many thin hanging branches
function willow(x, z) {
  push();
  translate(x, 0, z);
  fill(80, 64, 50);
  push(); translate(0, -7, 0); cylinder(0.9, 14, 6, 1); pop();
  fill(118, 150, 70);
  push(); translate(0, -15, 0); sphere(4, 7, 5); pop();
  for (let k = 0; k < 26; k++) {
    let a = (k / 26) * TWO_PI;
    let r = random(2.5, 5.5);
    fill(...random([[128, 164, 74], [108, 146, 64], [146, 176, 90]]));
    boxAt(cos(a) * r, -9 - random(0, 3), sin(a) * r, 0.5, random(10, 14), 0.5);
  }
  pop();
}

// Little cart selling deer crackers (shika senbei)
function senbeiStall(x, z) {
  push();
  translate(x, 0, z);
  fill(120, 84, 56);
  boxAt(0, -2.5, 0, 3, 5, 6);
  fill(230, 214, 170);
  boxAt(0, -5.2, 0, 3.2, 0.4, 6.2);
  for (let k = -2; k <= 2; k++) {
    fill(206, 168, 106);
    push(); translate(0.6, -5.6, k * 1.1); cylinder(0.5, 0.25, 8, 1); pop(); // stacks of crackers
  }
  fill(200, 60, 50);
  boxAt(0, -9.4, 0, 3.6, 0.5, 7);
  fill(90, 70, 50);
  for (let s of [-1, 1]) boxAt(0, -7.4, s * 3, 0.3, 4, 0.3);
  pop();
}

function drawNandaimon(gz) {
  let wood = [96, 66, 48];
  let tile = [64, 66, 68];
  push();
  translate(0, 0, gz);
  fill(...wood);
  for (let sx of [-21, -11, 11, 21]) {
    for (let sz of [-6, 6]) {
      push();
      translate(sx, -11, sz);
      cylinder(0.9, 22, 10, 1);
      pop();
    }
  }
  boxAt(0, -22.5, 0, 48, 1.5, 14);
  fill(...tile);
  push(); translate(0, -23, 0); hipRoof(62, 26, 10); pop();
  fill(...wood);
  boxAt(0, -31, 0, 44, 7, 13);
  fill(...tile);
  push(); translate(0, -34, 0); hipRoof(64, 28, 13); pop();
  pop();
}

// The long roofed corridor (kairo) around Todai-ji, with its middle gate (chumon)
function drawCorridor(cz) {
  let wood = [150, 60, 40];
  let plaster = [234, 226, 210];
  let tile = [64, 66, 70];
  for (let s of [-1, 1]) {
    push();
    translate(s * 66, 0, cz);
    fill(...plaster);
    boxAt(0, -4.5, 0, 100, 9, 5);
    fill(...wood);
    for (let x = -48; x <= 48; x += 6) boxAt(x, -4.5, 2.6, 0.8, 9, 0.4);
    fill(...tile);
    push(); translate(0, -9, 0); hipRoof(104, 10, 4); pop();
    pop();
  }
  push();
  translate(0, 0, cz);
  fill(...wood);
  boxAt(0, -8, 0, 32, 16, 10);
  fill(30, 24, 22);
  boxAt(0, -6, 5.1, 10, 12, 0.3);   // the open doorway
  fill(...tile);
  push(); translate(0, -16, 0); hipRoof(42, 18, 6); pop();
  fill(...wood);
  boxAt(0, -21, 0, 26, 6, 8);
  fill(...tile);
  push(); translate(0, -24, 0); hipRoof(38, 16, 8); pop();
  pop();
}

function drawDaibutsuden(hz) {
  let wood = [92, 60, 44];
  let plaster = [236, 228, 212];
  let tile = [60, 64, 68];
  push();
  translate(0, 0, hz);
  fill(170, 164, 150);
  boxAt(0, -1.5, 0, 180, 3, 115); // stone platform

  fill(...plaster);
  boxAt(0, -14, 0, 150, 22, 90);
  fill(...wood);
  for (let x = -72; x <= 72; x += 12) boxAt(x, -14, 45.3, 1.6, 22, 0.6);
  boxAt(0, -24.3, 45.3, 150, 1.4, 0.6);
  boxAt(0, -4, 45.3, 150, 1.4, 0.6);
  fill(60, 40, 30);
  boxAt(0, -11, 45.5, 22, 18, 0.6); // big front doors
  fill(...tile);
  push(); translate(0, -25, 0); hipRoof(176, 112, 14); pop();

  fill(...plaster);
  boxAt(0, -40, 0, 118, 18, 68);
  fill(...wood);
  for (let x = -54; x <= 54; x += 12) boxAt(x, -40, 34.3, 1.4, 18, 0.6);
  fill(40, 30, 28);
  boxAt(0, -41, 34.4, 20, 8, 0.6); // window where the Buddha looks out
  // Curved gable (karahafu) over that window: an arch of short pieces
  fill(...tile);
  for (let k = 0; k < 12; k++) {
    let a0 = PI + (k / 12) * PI, a1 = PI + ((k + 1) / 12) * PI;
    beam([cos(a0) * 14, -45 + sin(a0) * 6, 37], [cos(a1) * 14, -45 + sin(a1) * 6, 37], 1.6);
  }
  fill(214, 170, 70);
  push(); translate(0, -51.5, 37.5); sphere(1.1, 8, 6); pop();
  fill(...tile);
  push(); translate(0, -49, 0); hipRoof(150, 94, 24); pop();

  fill(214, 170, 70); // golden ornaments (shibi) at the ends of the ridge
  boxAt(-37, -75, 0, 2.5, 4.5, 3.5);
  boxAt(37, -75, 0, 2.5, 4.5, 3.5);
  pop();

  // Octagonal bronze lantern in front of the hall
  push();
  translate(0, 0, hz + 75);
  fill(70, 62, 50);
  boxAt(0, -1, 0, 6, 2, 6);
  push(); translate(0, -5, 0); cylinder(0.8, 8, 8, 1); pop();
  push(); translate(0, -10.5, 0); cylinder(2.6, 4, 8, 1); pop();
  fill(255, 214, 140);
  push(); translate(0, -10.5, 0); cylinder(2.7, 2.2, 8, 1); pop();
  fill(70, 62, 50);
  push(); translate(0, -12.5, 0); taper(3.6, 0.6, 3, 8, [70, 62, 50]); pop();
  pop();
}

// Deer body with its legs (the head is drawn apart, so it can move)
function deerBodyShape() {
  let brown = [156, 104, 62];
  fill(...brown);
  push(); translate(0, -6.2, 0); ellipsoid(3.6, 2.1, 1.7, 10, 8); pop();
  fill(222, 206, 184);
  push(); translate(0.4, -5.1, 0); ellipsoid(2.6, 1.0, 1.3, 8, 6); pop(); // pale belly
  fill(...brown);
  for (let lx of [-2.4, 2.4]) {
    for (let lz of [-0.9, 0.9]) {
      boxAt(lx, -3.6, lz, 0.6, 3, 0.6);
      fill(130, 86, 52);
      boxAt(lx, -1.2, lz, 0.45, 2.4, 0.45);
      fill(40, 32, 28);
      boxAt(lx, -0.1, lz, 0.5, 0.3, 0.5);  // hooves
      fill(...brown);
    }
  }
  fill(240, 232, 220);
  push(); translate(-3.5, -6.4, 0); ellipsoid(0.5, 1.1, 1.2, 6, 4); pop(); // white rump
  fill(...brown);
  boxAt(-3.9, -6.9, 0, 0.6, 0.9, 0.5); // tail
}

function drawDeer(d, t, zT, body) {
  // Nara deer bow when someone walks by
  let dz = abs(d.z - zT);
  let bow = abs(d.x) < 50 ? constrain(map(dz, 40, 14, 0, 1), 0, 1) : 0;
  let graze = max(0, sin(t * 0.6 + d.phase));
  let head = -0.2 + 1.1 * max(bow, graze * 0.9);
  let brown = [156, 104, 62];

  push();
  translate(d.x, 0, d.z);
  rotateY(d.rot);
  scale(d.s);
  model(body);

  push(); // neck and head rotate together from the shoulders
  translate(2.8, -7.2, 0);
  rotateZ(head);
  fill(...brown);
  push(); translate(0.9, -1.6, 0); rotateZ(0.45); box(1.2, 3.6, 1.1); pop();
  push(); translate(2.1, -3.3, 0); ellipsoid(1.5, 0.9, 0.85, 8, 6); pop();
  fill(40, 30, 28);
  push(); translate(3.5, -3.2, 0); sphere(0.3, 6, 4); pop();     // nose
  fill(...brown);
  push(); translate(1.5, -4.1, 0.8); rotateX(-0.5 + sin(t * 2 + d.phase) * 0.15); box(0.4, 1, 0.3); pop(); // ears twitch
  push(); translate(1.5, -4.1, -0.8); rotateX(0.5); box(0.4, 1, 0.3); pop();
  if (d.stag) {                                                    // antlers
    fill(214, 200, 170);
    for (let s of [-1, 1]) {
      beam([1.8, -4, s * 0.4], [1.5, -6.2, s * 1.1], 0.22);
      beam([1.5, -6.2, s * 1.1], [2.2, -7.2, s * 1.2], 0.18);
      beam([1.6, -5.4, s * 0.8], [2.6, -5.9, s * 0.9], 0.16);
    }
  }
  pop();
  pop();
}

// ---------- Osaka: Dotonbori canal at dusk ----------
// Layout (x across, z along the walk):
//   x < -7      shops on the traveler's side: lit fronts, noren, lanterns
//   x = -4..4   promenade where she walks
//   x = 5..40   the canal (reflections, river boat, bridge)
//   x > 41      the far bank: billboards, a giant octopus, an oval ferris wheel

const WATER_Y = 2.5; // water surface sits a bit below the promenade (y = 0)
const BANNERS = ['たこ焼', 'お好み焼', 'ラーメン', '串カツ', 'うどん', '寿司', '焼鳥', 'かに'];

function makeOsaka() {
  randomSeed(53);
  // Like Tokyo, Osaka was modelled 5 times smaller than real life (the canal
  // was 2.5 m wide!), so it is drawn inside scale(S). Numbers here are local units.
  const S = 5;
  let facades = [];
  for (let k = 0; k < 6; k++) {
    facades.push(makeFacade([random(40, 60), random(30, 44), random(46, 62)], WARM_WINDOWS, random(0.3, 0.55)));
  }
  let signTex = OSAKA_WORDS.map((w, k) => makeSign(w, NEON[(k + 2) % NEON.length]));
  let bannerTex = BANNERS.map((w, k) => makeBanner(w, NEON[k % NEON.length]));

  // Traveler's side: one shop per building
  let left = [], signs = [], shops = [];
  let bz = 160;
  while (bz > -900) {
    let d = random(12, 22), w = random(16, 30), h = random(24, 80);
    left.push({ x: -(7 + w / 2), z: bz - d / 2, w, h, d, tex: floor(random(facades.length)) });
    shops.push({
      z: bz - d / 2, d,
      tex: floor(random(bannerTex.length)),
      noren: random([[40, 52, 110], [150, 40, 40], [30, 30, 34], [220, 210, 190]]),
      lanterns: random() < 0.7,
      stack: floor(random(2, 5)),    // how many light boxes stacked up the facade
      stackCols: [random(NEON), random(NEON), random(NEON), random(NEON)],
    });
    if (random() < 0.8) {
      let s = floor(random(signTex.length));
      let sh = 3.2 * signTex[s].ratio;
      signs.push({ x: -5.6, y: -(10 + sh / 2 + random(0, 10)), z: bz - random(2, d - 2), tex: s, sh });
    }
    bz -= d + random(0.3, 1.2);
  }

  // Far bank: tall buildings, each with a billboard and neon edges
  let right = [], boards = [];
  bz = 160;
  while (bz > -900) {
    let d = random(14, 26), w = random(18, 34), h = random(40, 110);
    right.push({ x: 42 + w / 2, z: bz - d / 2, w, h, d, tex: floor(random(facades.length)) });
    boards.push({
      z: bz - d / 2, y: -random(14, h * 0.6), w: d * 0.82, h: random(9, 16),
      col: random(NEON), col2: random(NEON), speed: random(0.5, 2), phase: random(TWO_PI),
      edge: random(NEON), top: -h,
    });
    bz -= d + random(0.3, 1.2);
  }

  // People standing on the bridge (just silhouettes)
  let people = [];
  for (let k = 0; k < 14; k++) people.push({ x: random(7, 38), dz: random(-2.5, 2.5), h: random(0.9, 1.1) });

  // Water streaks: short lines of colored light under the signs
  let streaks = [];
  for (let k = 0; k < 120; k++) {
    streaks.push({ x: random(6, 39), z: random(40, -250), w: random(1.5, 5), col: random(NEON), speed: random(0.4, 1.2), phase: random(TWO_PI) });
  }

  let world = bake(() => {
    // Ground on both banks (the canal between them stays open)
    groundPlane(0, -997.5, -600, 2005, 3000, [52, 44, 54]);
    groundPlane(0, 1040, -600, 2000, 3000, [52, 44, 54]);
    groundPlane(-0.05, 0, -600, 8, 3000, [96, 86, 92]); // promenade
    fill(70, 62, 66);
    boxAt(5, 1.25, -600, 0.6, 2.5, 3000);  // canal walls
    boxAt(40, 1.25, -600, 0.6, 2.5, 3000);
    fill(60, 50, 56);
    for (let k = 60; k * 3 > -900; k--) boxAt(4.6, -1.2, k * 3, 0.3, 2.4, 0.3); // railing posts
    fill(255, 214, 160);
    boxAt(4.6, -2.4, -400, 0.3, 0.3, 1200); // glowing handrail
    for (let sh of shops) shopFront(sh);
  });
  let leftB = bakeBuildings(left, facades, (3.5 * M) / S);
  let signGroups = bakeByTexture(signs, signTex, (s) => {
    push();
    translate(s.x, s.y, s.z);
    plane(3.2, s.sh);
    pop();
  });
  let bannerGroups = bakeByTexture(shops, bannerTex, (sh) => {
    let bw = min(sh.d * 0.7, 9);
    push();
    translate(-6.55, -8.4, sh.z);
    rotateY(HALF_PI);
    translate(0, 0, 0.25);
    plane(bw, bw * bannerTex[sh.tex].ratio);
    pop();
  });

  // The far bank is drawn twice (and the second time upside down, as the
  // reflection), so it matters even more that it is baked
  let rightB = bakeBuildings(right, facades, (3.5 * M) / S);
  let farStatic = bake(() => {
    for (let b of boards) boardFrame(b);
    drawArchBridge(-62, people);
  });

  return {
    name: 'Osaka', kanji: '大阪',
    room: [-30, 190],    // shops on the left, the canal on the right
    sky: { top: [0.16, 0.11, 0.32], hor: [0.98, 0.50, 0.42], sunCol: [1.0, 0.52, 0.30], sunPos: [0.66, 0.52], fog: 0.0005, stars: 0.4, clouds: 0.25 },
    particles: null,
    shots: [[0, 'follow'], [3, 'river'], [8, 'river'], [11, 'follow'], [13, 'low'], [16, 'low'], [-FADE, 'follow']],

    lights() {
      ambientLight(110, 80, 110);
      directionalLight(255, 150, 110, -0.7, 0.3, -0.5);
      directionalLight(90, 120, 255, 0.6, 0.3, -0.4);
    },

    // Everything on the canal and the far bank
    drawMirrored(z, t) {
      drawBuildings(rightB);
      model(farStatic);
      for (let b of boards) {
        if (b.z > z + 30 || b.z < z - 160) continue;
        drawBillboard(b, t);
      }
      drawOctopus(40.5, -22, -42, t);
      drawManekiNeko(40.6, -22, -92, t);
      drawOvalWheel(41.2, -52, -110, t);
      drawPufferfish(39.5, -16, -70, t);
      drawRiverBoat(23, -150 + t * 4, t);
    },

    draw(zWorld, t) {
      noLights(); // at dusk everything here glows with its own color
      noStroke();
      let z = zWorld / S; // traveler position in local units
      push();
      scale(S);
      model(world);
      drawBuildings(leftB);
      drawTextured(signGroups);
      drawTextured(bannerGroups);

      this.drawMirrored(z, t);

      // Reflection: the same things flipped upside down below the water,
      // shifted a tiny bit over time so it shimmers
      push();
      translate(sin(t * 1.7) * 0.25, 2 * WATER_Y, 0);
      scale(1, -1.03, 1);
      this.drawMirrored(z, t);
      pop();

      // Water: a dark, see-through surface over the reflection
      fill(16, 20, 46, 170);
      push();
      translate(22.5, WATER_Y, z - 1000);
      rotateX(HALF_PI);
      plane(35, 3000);
      pop();

      // Colored light streaks drifting and flickering on the water
      for (let st of streaks) {
        if (st.z > z + 15 || st.z < z - 120) continue;
        let a = 50 + 50 * sin(t * 3 * st.speed + st.phase);
        fill(st.col[0], st.col[1], st.col[2], a);
        boxAt(st.x + sin(t * st.speed + st.phase) * 1.5, WATER_Y - 0.05, st.z, st.w, 0.02, 0.25);
      }
      pop();
    },
  };
}

// Shop on the traveler's side: lit front, noren curtain, red lanterns under
// the eave and stacked light boxes going up (the banner is baked apart, it has a texture)
function shopFront(sh) {
  push();
  translate(-6.55, 0, sh.z);
  rotateY(HALF_PI); // now local x runs along the street, +z points to the promenade

  fill(255, 206, 140);
  push(); translate(0, -3.2, 0.02); plane(sh.d * 0.82, 5.6); pop(); // warm shop window

  fill(...sh.noren); // noren: three panels with gaps
  let nw = sh.d * 0.82 / 3;
  for (let k = -1; k <= 1; k++) {
    push(); translate(k * nw, -5.2, 0.6); plane(nw * 0.92, 1.8); pop();
  }

  fill(30, 26, 30); // eave
  push(); translate(0, -6.8, 0.9); box(sh.d * 0.95, 0.35, 1.8); pop();

  if (sh.lanterns) { // red chochin hanging from the eave
    for (let x = -sh.d * 0.4; x <= sh.d * 0.4; x += 2.2) {
      fill(230, 60, 46);
      push(); translate(x, -5.9, 1.6); ellipsoid(0.5, 0.7, 0.5, 8, 6); pop();
      fill(255, 210, 160);
      push(); translate(x, -5.9, 1.6); box(1.06, 0.14, 0.14); pop();
    }
  }

  for (let k = 0; k < sh.stack; k++) { // light boxes stacked up the facade
    fill(...sh.stackCols[k]);
    push(); translate(sh.d * 0.25, -12 - k * 4, 0.35); box(2.6, 2.6, 0.6); pop();
    fill(255, 250, 240, 220);
    push(); translate(sh.d * 0.25, -12 - k * 4, 0.7); plane(1.8, 0.35); pop();
  }
  pop();
}

// The parts of a billboard that never change: neon frame and the tube up the corner
function boardFrame(b) {
  push();
  translate(41.7, b.y, b.z);
  rotateY(-HALF_PI);
  fill(...b.edge);
  push(); translate(0, -b.h / 2 - 0.3, 0.1); box(b.w + 0.6, 0.35, 0.2); pop();
  push(); translate(0, b.h / 2 + 0.3, 0.1); box(b.w + 0.6, 0.35, 0.2); pop();
  pop();
  fill(...b.edge);
  let len = -b.top - 4;
  boxAt(41.5, b.top / 2 - 2, b.z + b.w * 0.6, 0.3, len, 0.3);
}

// The animated part of a billboard: pulsing color and light bands sliding across
function drawBillboard(b, t) {
  let k = 0.75 + 0.25 * sin(t * b.speed * 3 + b.phase); // pulse
  push();
  translate(41.7, b.y, b.z);
  rotateY(-HALF_PI);
  fill(b.col[0] * k, b.col[1] * k, b.col[2] * k);
  plane(b.w, b.h);
  fill(b.col2[0], b.col2[1], b.col2[2], 200);
  for (let i = 0; i < 3; i++) {
    let u = posMod(t * 0.25 * b.speed + i / 3, 1); // 0..1 across the board
    push();
    translate((u - 0.5) * b.w * 0.85, 0, 0.05);
    plane(b.w * 0.08, b.h * 0.8);
    pop();
  }
  fill(255, 255, 255, 170 * k);
  push(); translate(0, b.h * 0.28, 0.08); plane(b.w * 0.6, b.h * 0.1); pop();
  pop();
}

// Giant octopus sign: a head and 8 waving tentacles
function drawOctopus(x, y, z, t) {
  push();
  translate(x, y, z);
  rotateY(-HALF_PI * 0.65); // face the canal and the camera
  scale(1.7);
  fill(236, 86, 70);
  push(); translate(0, -2, 0); ellipsoid(4.2, 5, 3.8, 14, 10); pop(); // head
  fill(255);
  push(); translate(0, -1.3, 3.6); box(8.6, 1.1, 0.6); pop();         // headband
  for (let s of [-1, 1]) {                                              // eyes
    fill(255);
    push(); translate(s * 1.6, 1.4, 3.3); sphere(1.1, 10, 8); pop();
    fill(20);
    let look = sin(t * 0.8) * 0.3; // the pupils look around
    push(); translate(s * 1.6 + look, 1.5, 4.3); sphere(0.5, 8, 6); pop();
  }
  for (let i = 0; i < 8; i++) {
    let ang = map(i, 0, 7, 0.12, 0.88) * PI; // fan of directions, pointing down
    let px = cos(ang) * 3, py = 2.5 + sin(ang) * 1.5;
    for (let sgm = 0; sgm < 6; sgm++) {
      // each segment turns a little more, so the tentacle curls and waves
      ang += sin(t * 2 + i * 0.9 + sgm * 0.5) * 0.18;
      px += cos(ang) * 1.5;
      py += sin(ang) * 1.5;
      fill(236 - sgm * 6, 86 + sgm * 4, 70);
      push(); translate(px, py, 0.5); sphere(1.15 - sgm * 0.13, 8, 6); pop();
    }
  }
  pop();
}

// Giant waving lucky cat (maneki-neko) on a neon panel. The raised paw
// invites good fortune in; it waves back and forth all the time
function drawManekiNeko(x, y, z, t) {
  let white = [250, 248, 240];
  push();
  translate(x, y, z);
  rotateY(-HALF_PI * 0.7); // face the canal and the camera
  fill(46, 26, 70);
  boxAt(0, 0, -2.5, 14, 16, 0.6);                  // panel
  fill(255, 120, 60);
  for (let [w, h, py] of [[14.6, 0.5, -8], [14.6, 0.5, 8]]) boxAt(0, py, -2.1, w, h, 0.3);
  for (let px of [-7.1, 7.1]) boxAt(px, 0, -2.1, 0.5, 16, 0.3);
  // little lights chasing around the frame
  for (let i = 0; i < 20; i++) {
    let on = (i + floor(t * 8)) % 4 === 0;
    fill(on ? color(255, 240, 160) : color(140, 70, 40));
    boxAt(-6.6 + (i % 10) * 1.47, i < 10 ? -7.4 : 7.4, -1.9, 0.5, 0.5, 0.3);
  }
  scale(1.5);
  fill(...white);
  push(); translate(0, 2, 0); ellipsoid(2.6, 3, 2.2, 12, 10); pop();      // body
  push(); translate(0, -2.4, 0.2); sphere(2.3, 12, 10); pop();            // head
  for (let s of [-1, 1]) {
    fill(...white);
    push(); translate(s * 1.4, -4.3, 0.2); rotateZ(s * 0.35); box(1.2, 1.4, 0.8); pop(); // ears
    fill(240, 150, 160);
    push(); translate(s * 1.4, -4.2, 0.62); rotateZ(s * 0.35); box(0.6, 0.8, 0.1); pop();
    fill(30);
    for (let h of [-1, 1]) {                                               // closed happy eyes: ^ ^
      push(); translate(s * 0.85 + h * 0.22, -2.6, 2.3); rotateZ(h * 0.55); box(0.5, 0.16, 0.1); pop();
    }
    fill(60);
    for (let w = -1; w <= 1; w++) {                                        // whiskers
      push(); translate(s * 1.5, -1.7 + w * 0.3, 2.2); rotateZ(w * 0.15 * s); box(1.4, 0.06, 0.06); pop();
    }
  }
  fill(240, 120, 130);
  boxAt(0, -1.9, 2.45, 0.35, 0.25, 0.1);                                  // nose
  fill(210, 40, 40);
  push(); translate(0, -0.2, 0.2); rotateX(HALF_PI); torus(2.0, 0.3, 14, 6); pop(); // red collar
  fill(240, 200, 60);
  push(); translate(0, 0.3, 2.2); sphere(0.45, 8, 6); pop();              // bell
  push(); translate(0.9, 2.4, 2.0); rotateZ(0.2); ellipsoid(1.0, 1.4, 0.3, 10, 6); pop(); // gold koban coin
  fill(...white);
  push(); translate(1.2, 2.1, 1.7); sphere(0.75, 8, 6); pop();            // paw holding the coin
  push();                                                                  // the waving paw, raised beside the head
  translate(-2.4, 0.4, 1.0);
  rotateZ(-0.35 + sin(t * 5) * 0.35);
  push(); translate(0, -1.7, 0); ellipsoid(0.75, 1.9, 0.75, 8, 6); pop();
  fill(240, 150, 160);
  push(); translate(0, -3.2, 0.62); sphere(0.32, 6, 4); pop();            // pink paw pad
  pop();
  pop();
}

// Oval ferris wheel on the side of a building, gondolas going around
function drawOvalWheel(x, y, z, t) {
  let rx = 9, ry = 14;
  push();
  translate(x, y, z);
  rotateY(-HALF_PI * 0.75);
  fill(40, 34, 46);
  box(6, ry * 2 + 10, 3); // tower behind it
  let n = 56;
  for (let i = 0; i < n; i++) {
    let a = (i / n) * TWO_PI;
    let lit = (i + floor(t * 12)) % 8 < 5; // lights chasing around the rim
    fill(lit ? color(255, 220, 90) : color(120, 90, 40));
    push(); translate(cos(a) * rx, sin(a) * ry, 2); box(0.9, 0.9, 0.5); pop();
  }
  for (let i = 0; i < 16; i++) {
    let a = (i / 16) * TWO_PI + t * 0.15;
    fill(...NEON[i % NEON.length]);
    push(); translate(cos(a) * rx, sin(a) * ry + 1, 2.8); box(1.4, 1.8, 1.4); pop();
  }
  pop();
}

// Pufferfish lantern: a round body covered in little spikes
function drawPufferfish(x, y, z, t) {
  push();
  translate(x, y + sin(t * 1.3) * 0.4, z);
  rotateY(-HALF_PI + sin(t * 0.7) * 0.25);
  fill(250, 210, 120);
  sphere(3.2, 14, 10);
  fill(220, 150, 70);
  for (let i = 0; i < 26; i++) {
    let a = i * 2.39996;               // golden angle spreads the spikes evenly
    let yy = map(i, 0, 25, -0.9, 0.9);
    let r = sqrt(1 - yy * yy);
    push();
    translate(cos(a) * r * 3.2, yy * 3.2, sin(a) * r * 3.2);
    box(0.4, 0.4, 0.4);
    pop();
  }
  fill(20);
  push(); translate(-1.2, -0.6, 2.9); sphere(0.45, 8, 6); pop();
  push(); translate(1.2, -0.6, 2.9); sphere(0.45, 8, 6); pop();
  fill(240, 120, 90);
  push(); translate(0, 3.3, -1); rotateX(0.5); box(2.4, 0.4, 1.6); pop(); // fin
  pop();
}

// Arched bridge across the canal, with people on it
function drawArchBridge(bzz, people) {
  let segs = 16;
  let lift = (u) => -2.5 - sin(u * PI) * 3.5; // height of the deck along the arch
  for (let i = 0; i < segs; i++) {
    let u0 = i / segs, u1 = (i + 1) / segs;
    let x0 = lerp(5, 40, u0), x1 = lerp(5, 40, u1);
    let y = (lift(u0) + lift(u1)) / 2;
    fill(58, 52, 62);
    boxAt((x0 + x1) / 2, y, bzz, x1 - x0 + 0.2, 1.4, 9);
    fill(255, 220, 160); // lights along the railing
    boxAt((x0 + x1) / 2, y - 1.8, bzz + 4.4, 0.5, 0.5, 0.5);
    fill(40, 36, 44);
    boxAt((x0 + x1) / 2, y - 1.1, bzz + 4.4, x1 - x0 + 0.2, 0.25, 0.3);
  }
  for (let p of people) {
    let y = lift((p.x - 5) / 35) - 0.7;
    fill(26, 22, 30);
    boxAt(p.x, y - 2 * p.h, bzz + p.dz, 0.9, 3.4 * p.h, 0.7);
    push(); translate(p.x, y - 4.2 * p.h, bzz + p.dz); sphere(0.55, 8, 6); pop();
  }
}

// River cruise boat drifting toward the camera
function drawRiverBoat(x, z, t) {
  push();
  translate(x, WATER_Y - 0.6 + sin(t * 1.5) * 0.1, z);
  fill(36, 40, 60);
  box(5, 1.6, 16);
  fill(230, 230, 236);
  boxAt(0, -1.4, -1, 4.4, 1.4, 11);
  fill(255, 220, 160); // warm windows on the cabin
  for (let k = -4; k <= 3; k++) boxAt(0, -1.5, k * 1.3 - 0.5, 4.5, 0.6, 0.8);
  fill(36, 40, 60);
  boxAt(0, -2.3, -1, 4.8, 0.3, 11.6);
  for (let k = 0; k < 9; k++) { // string of bulbs from bow to stern
    fill(...NEON[k % NEON.length]);
    boxAt(0, -3.2 - sin((k / 8) * PI) * 0.8, -7 + k * 1.75, 0.35, 0.35, 0.35);
  }
  pop();
}

// ---------- Hiroshima: Peace Memorial Park at dusk ----------
// She walks along the Motoyasu river. Across the water stands the A-Bomb Dome.
// Paper lanterns float on the river, doves fly over, and the walk ends in
// front of the Flame of Peace and the Cenotaph, where she stops.
//   x < -5      the park: lawn, camphor trees, the Children's Peace Monument
//   x = -4..5   riverside promenade
//   x = 6..46   the river
//   x > 47      the far bank: the Dome and the city behind it

const MEMORIAL_X = -30; // the Cenotaph and the Flame stand in the park, to her left

function makeHiroshima(info) {
  randomSeed(71);
  // Modelled 5 times smaller than real life, drawn inside scale(S) like Osaka.
  // The benches, lamps and lanterns below are sized for that (a bench 5 local
  // units long is 25 world units, 1.8 m)
  const S = 5;
  let endZ = -walkDist(info, info.duration) / S; // where she stops (local)
  let facades = [];
  for (let k = 0; k < 4; k++) {
    facades.push(makeFacade([random(60, 80), random(56, 70), random(66, 84)], WARM_WINDOWS, random(0.25, 0.45)));
  }

  let lanterns = [];
  for (let k = 0; k < 60; k++) {
    lanterns.push({ x: random(9, 43), z: random(-120, 0), col: random([[255, 236, 200], [255, 214, 160], [255, 200, 210], [220, 236, 255]]), phase: random(TWO_PI), drift: random(1, 2.2) });
  }
  let doves = [];
  for (let k = 0; k < 9; k++) doves.push({ r: random(25, 45), y: random(-20, -34), speed: random(0.25, 0.4), phase: random(TWO_PI), flap: random(7, 10) });

  let world = bake(() => {
    // Ground on both banks, the river between them
    groundRect(-2000, 6, 1500, -2500, [86, 116, 66]);            // park lawn
    groundRect(47, 2000, 1500, -2500, [70, 70, 74]);             // far bank
    groundPlane(-0.05, 0.5, -600, 9, 3000, [196, 188, 176]);     // promenade
    fill(150, 144, 136);
    for (let k = 60; k * 6 > -1200; k--) boxAt(0.5, -0.06, k * 6, 9, 0.04, 0.2); // paving lines
    fill(124, 118, 110);
    boxAt(6, 1.5, -600, 1, 3, 3000);                             // river walls
    boxAt(47, 1.5, -600, 1, 3, 3000);
    fill(140, 134, 124);
    for (let k = 0; k < 4; k++) boxAt(6.6 + k * 0.7, 0.4 + k * 0.6, -600, 0.7, 0.4, 3000); // steps down to the water

    // Lamps and benches along the promenade
    for (let k = 4; k * 30 > -900; k--) {
      let lz = k * 30;
      if (abs(lz - endZ) < 10) continue; // no lamp right next to her bench
      fill(50, 52, 56);
      push(); translate(5.3, -6, lz); cylinder(0.25, 12, 6, 1); pop();
      fill(255, 226, 170);
      push(); translate(5.3, -12.4, lz); sphere(0.8, 8, 6); pop();
      if (k % 2 === 0) parkBench(-6.5, lz - 12, true);
    }

    // Camphor trees on the park side
    for (let k = 0; k < 90; k++) {
      let x = -random(26, 120);           // big crowns: kept away from the promenade
      let z = random(200, endZ - 300);
      if (z < endZ + 40 && z > endZ - 110 && x > -75) continue; // keep the memorial area open
      if (abs(z - (endZ + 190)) < 22 && x > -40) continue;      // and the Children's monument
      if (x > -44 && x < -18 && z > endZ + 40) continue;        // and a lane for the side camera
      drawRoundTree({ x, z, s: random(1.3, 2.3), cols: [random(LEAFY), random(LEAFY), random(LEAFY)] });
    }

    // The bench where she sits at the end, facing the river and the Dome
    parkBench((SIT.x - SIT.back) / S, endZ, false);
    childrensMonument(-24, endZ + 190);
    push();
    translate(MEMORIAL_X, 0, endZ - 50);
    scale(1.6);
    drawCenotaph(0);
    pop();
    flameOfPeace(MEMORIAL_X, endZ - 20);

    // City lights far away, behind the Dome
    for (let k = 0; k < 40; k++) {
      fill(255, 220, 170);
      boxAt(random(100, 600), -random(1, 40), random(-100, -1500), 1.4, 0.6, 1.4);
    }
  });

  // The far bank is baked apart: it is drawn twice, once as the reflection
  let farBuildings = [];
  for (let k = 0; k < 50; k++) {
    let w = random(16, 40);
    let x = 48 + random(40, 300);
    let z = random(150, -1200);
    if (abs(z - (endZ - 30)) < 50 && x < 120) continue; // nothing right behind the Dome
    farBuildings.push({ x, z, w, d: w, h: random(18, 70), tex: floor(random(facades.length)) });
  }
  let farB = bakeBuildings(farBuildings, facades, (3.5 * M) / S);
  let farStatic = bake(() => {
    atomicBombDome(66, endZ - 30);
    for (let k = 0; k < 40; k++) {
      let z = random(150, -1000);
      if (abs(z - (endZ - 30)) < 35) continue;
      drawRoundTree({ x: random(52, 60), z, s: random(1, 1.6), cols: [random(LEAFY), random(LEAFY), random(LEAFY)] });
    }
  });

  return {
    name: 'Hiroshima', kanji: '広島',
    room: [-400, 220],
    sky: { top: [0.26, 0.28, 0.50], hor: [1.0, 0.72, 0.56], sunCol: [1.0, 0.62, 0.42], sunPos: [0.72, 0.55], fog: 0.0006, stars: 0.2, clouds: 0.5 },
    particles: null,
    shots: [[0, 'follow'], [3, 'parkSide'], [7.5, 'parkSide'], [10.5, 'follow'], [-ENDING.stop, 'follow'], [-ENDING.seated, 'seated'], [-4, 'seated'], [-0.01, 'goodbye']],

    lights() {
      ambientLight(120, 100, 110);
      directionalLight(255, 180, 130, -0.6, 0.45, -0.5);
      directionalLight(80, 90, 150, 0.6, 0.3, 0.5);
    },

    drawMirrored(z, t) {
      drawBuildings(farB);
      model(farStatic);
      // Floating lanterns, drifting slowly downstream (toward the camera)
      for (let l of lanterns) {
        let wz = l.z + t * l.drift * 0.3;
        let lz = z + 16 - posMod(z + 16 - wz, 120);
        let bob = sin(t * 1.4 + l.phase) * 0.03;
        push();
        translate(l.x + sin(t * 0.3 + l.phase) * 0.6, WATER_Y - 0.45 + bob, lz);
        rotateY(l.phase);
        fill(...l.col);
        box(0.6, 0.6, 0.6);                  // paper lantern, about 30 cm
        fill(90, 70, 50);
        boxAt(0, 0.35, 0, 0.75, 0.12, 0.75);
        pop();
      }
    },

    draw(zWorld, t) {
      noStroke();
      let z = zWorld / S;
      push();
      scale(S);
      model(world);
      this.drawMirrored(z, t);
      push();
      translate(sin(t * 1.3) * 0.2, 2 * WATER_Y, 0);
      scale(1, -1.03, 1);
      this.drawMirrored(z, t);
      pop();

      // The flame flickers: a few glowing cones, not affected by light
      noLights();
      for (let k = 0; k < 3; k++) {
        let f = 1 + 0.25 * sin(t * (9 + k * 3) + k);
        fill(...[[255, 120, 40], [255, 180, 60], [255, 236, 160]][k]);
        push();
        translate(MEMORIAL_X, -6.6 - k * 0.3, endZ - 20);
        rotateX(PI);          // cone pointing up
        scale(1, f, 1);
        cone(1.3 - k * 0.35, 3.4 - k * 0.6, 8, 1);
        pop();
      }
      // Doves flying in slow circles over the river
      fill(245, 245, 250);
      for (let d of doves) {
        let a = t * d.speed + d.phase;
        let flap = sin(t * d.flap + d.phase) * 0.7;
        push();
        translate(26 + cos(a) * d.r, d.y + sin(a * 2) * 2, z - 50 + sin(a) * d.r);
        rotateY(-a);
        scale(0.3);
        ellipsoid(0.7, 0.55, 1.4, 6, 4);
        for (let s of [-1, 1]) {
          push(); rotateZ(s * flap); translate(s * 1.6, 0, 0); box(3, 0.1, 1.2); pop();
        }
        pop();
      }
      this.lights();

      // River surface over the reflection
      fill(40, 50, 80, 175);
      push();
      translate(26.5, WATER_Y, z - 1000);
      rotateX(HALF_PI);
      plane(40, 3000);
      pop();
      // Sunset light on the water
      fill(255, 170, 120, 70 + 30 * sin(t * 2));
      for (let k = 0; k < 8; k++) boxAt(32 + sin(t * 0.7 + k) * 2, WATER_Y - 0.05, z - 40 - k * 6, 6 - k * 0.5, 0.02, 0.4);
      pop();
    },
  };
}

// Wooden park bench along the river (Hiroshima local units, 1 = 5 world).
// 1.8 m long, seat 0.39 m high: right for her legs, so her feet reach the ground
function parkBench(x, z, back) {
  fill(120, 90, 66);
  boxAt(x, -1.0, z, 1.3, 0.16, 5);                      // seat
  if (back) boxAt(x - 0.6, -1.9, z, 0.16, 1.4, 5);       // backrest (the end bench has none: her backpack)
  fill(60, 60, 64);
  for (let s of [-1, 1]) boxAt(x, -0.46, z + s * 2, 1.1, 0.92, 0.25); // legs
}

// The A-Bomb Dome (Genbaku Dome), kept as it was after 1945: brick walls with
// empty windows, broken tops, and the bare steel frame of the dome
function atomicBombDome(x, z) {
  let brick = [176, 150, 120];
  let dark = [56, 50, 48];
  let steel = [76, 72, 68];
  push();
  translate(x, 0, z);
  fill(...brick);
  boxAt(0, -11, 0, 26, 22, 44);               // main building, three floors
  fill(...dark);
  for (let fl = 0; fl < 3; fl++) {
    for (let k = -4; k <= 4; k++) boxAt(-13.05, -3.8 - fl * 7, k * 4.6, 0.3, 3.6, 2.1);   // windows to the river
    for (let k = -2; k <= 2; k++) boxAt(k * 4.6, -3.8 - fl * 7, 22.05, 2.1, 3.6, 0.3);     // windows to the camera
  }
  fill(...brick);
  for (let k = 0; k < 16; k++) {               // broken edges on the roofline
    boxAt(random(-12, 12), -22 - random(0, 3), random(-21, 21), random(1.5, 5), random(1, 4), random(1.5, 5));
  }
  // Stairwell drum under the dome
  push(); translate(-3, -22, 0); taper(8.6, 8.2, 11, 8, brick); pop();
  fill(...dark);
  for (let k = 0; k < 8; k++) {
    let a = (k / 8) * TWO_PI + PI / 8;
    push(); translate(-3 + cos(a) * 8.3, -27.5, sin(a) * 8.3); rotateY(-a); box(0.4, 3.6, 2); pop();
  }
  // The dome: only its steel ribs remain
  fill(...steel);
  let R = 7.8;
  let cy = -33;
  for (let m = 0; m < 12; m++) {
    let a = (m / 12) * TWO_PI;
    for (let s = 0; s < 7; s++) {
      let e0 = (s / 7) * HALF_PI;
      let e1 = ((s + 1) / 7) * HALF_PI;
      beam([-3 + cos(a) * cos(e0) * R, cy - sin(e0) * R, sin(a) * cos(e0) * R],
           [-3 + cos(a) * cos(e1) * R, cy - sin(e1) * R, sin(a) * cos(e1) * R], 0.32);
    }
  }
  for (let e of [0.02, 0.55]) {                // two rings
    let r = cos(e) * R;
    for (let m = 0; m < 16; m++) {
      let a0 = (m / 16) * TWO_PI, a1 = ((m + 1) / 16) * TWO_PI;
      beam([-3 + cos(a0) * r, cy - sin(e) * R, sin(a0) * r], [-3 + cos(a1) * r, cy - sin(e) * R, sin(a1) * r], 0.3);
    }
  }
  pop();
}

// The Cenotaph: a saddle-shaped concrete arch (like the roof of an ancient
// clay house) sheltering a stone chest
function drawCenotaph(z) {
  push();
  translate(0, 0, z);
  fill(160, 156, 148);
  boxAt(0, -0.4, 0, 34, 0.8, 16);
  fill(66, 66, 70);
  boxAt(0, -2, 0, 5, 3.2, 3);
  fill(200, 194, 184);
  let n = 22;
  for (let k = 0; k < n; k++) {
    let u0 = k / n, u1 = (k + 1) / n;
    let x0 = lerp(-13, 13, u0), x1 = lerp(-13, 13, u1);
    let y0 = -11 * (1 - pow(2 * u0 - 1, 2)), y1 = -11 * (1 - pow(2 * u1 - 1, 2));
    let depth = 7 + 3 * pow(2 * ((u0 + u1) / 2) - 1, 2); // wider at the feet: the saddle shape
    push();
    translate((x0 + x1) / 2, (y0 + y1) / 2 - 0.8, 0);
    rotateZ(atan2(y1 - y0, x1 - x0));
    box(Math.hypot(x1 - x0, y1 - y0) + 0.3, 1.6, depth);
    pop();
  }
  pop();
}

// The Flame of Peace: a pedestal like two open hands, in a long pond.
// It will burn until the last nuclear weapon is gone.
function flameOfPeace(x, z) {
  push();
  translate(x, 0, z);
  fill(120, 116, 110);
  boxAt(0, -0.3, 6, 12, 0.6, 22);              // pond rim
  fill(70, 90, 110);
  boxAt(0, -0.62, 6, 11, 0.1, 21);             // pond water
  fill(150, 146, 138);
  boxAt(0, -2, 0, 3, 4, 3);                    // pedestal
  for (let s of [-1, 1]) {                     // the two hands, opening upward
    push(); translate(s * 1.8, -4.8, 0); rotateZ(s * 0.5); box(1, 3.6, 3); pop();
  }
  pop();
}

// Children's Peace Monument (for Sadako Sasaki and the children of the bomb),
// with glass booths full of colorful paper crane garlands
function childrensMonument(x, z) {
  let stone = [176, 170, 160];
  let bronze = [120, 100, 64];
  push();
  translate(x, 0, z);
  fill(...stone);
  boxAt(0, -1, 0, 12, 2, 12);
  for (let k = 0; k < 3; k++) {                 // three legs that meet at the top
    let a = (k / 3) * TWO_PI;
    beam([cos(a) * 4.5, -2, sin(a) * 4.5], [0, -20, 0], 1.4);
  }
  fill(...bronze);
  push(); translate(0, -21.5, 0); taper(1.2, 0.4, 3.2, 6, bronze); pop(); // the girl
  push(); translate(0, -25.4, 0); sphere(0.6, 6, 4); pop();
  beam([0, -24, 0], [0, -28.5, 0], 0.25);                                 // arms raised
  fill(214, 180, 90);
  push(); translate(0, -29.2, 0); rotateZ(0.3); box(2.6, 0.2, 0.9); pop(); // the golden crane
  pop();

  // Glass booths with paper cranes
  for (let b = 0; b < 3; b++) {
    push();
    translate(x - 2 + b * 9, 0, z + 18);
    fill(80, 76, 72);
    boxAt(0, -0.3, 0, 7.5, 0.6, 3.5);
    boxAt(0, -9, 0, 7.5, 0.4, 3.5);
    for (let k = 0; k < 18; k++) {
      fill(...random([[230, 60, 70], [250, 170, 60], [250, 230, 90], [80, 180, 110], [70, 140, 230], [170, 90, 200], [250, 140, 170], [250, 250, 250]]));
      boxAt(-3.2 + k * 0.38, -4.7, random(-0.6, 0.6), 0.28, 8, 0.28);
    }
    fill(210, 230, 240, 70);
    boxAt(0, -4.7, 1.8, 7.5, 8.6, 0.1);        // the glass
    pop();
  }
}

// ============================================================
// Shared building blocks
// ============================================================

// Bakes everything drawn inside fn into one geometry (one draw call)
function bake(fn) {
  return buildGeometry(() => {
    noStroke();
    fn();
  });
}

// Bakes textured planes, one geometry per texture: all the faces that use the
// same image are drawn together
function bakeByTexture(items, textures, drawItem) {
  let groups = [];
  textures.forEach((tex, k) => {
    let mine = items.filter((it) => it.tex === k);
    if (mine.length === 0) return;
    groups.push({ img: tex.img, geom: bake(() => mine.forEach(drawItem)) });
  });
  return groups;
}

function drawTextured(groups) {
  for (let g of groups) {
    texture(g.img);
    model(g.geom);
  }
  fill(255); // stop using the texture
}

// Buildings with window textures: the walls are one baked shape, and the
// faces with windows are baked in groups, one per texture.
// floorH: height of one floor. With it, the window texture repeats so every
// window has the same real size, whatever the size of the building.
// Without it (far skylines), the texture is stretched over the whole face.
function bakeBuildings(list, facades, floorH) {
  let walls = bake(() => {
    for (let b of list) {
      fill(...facades[b.tex].wall);
      boxAt(b.x, -b.h / 2, b.z, b.w, b.h, b.d);
    }
  });
  // The two faces we actually see (toward the street and toward the camera)
  let faces = bakeByTexture(list, facades, (b) => {
    let side = b.x > 0 ? -1 : 1; // which way is the street
    push();
    translate(b.x, -b.h / 2, b.z);
    push();
    translate(side * (b.w / 2 + 0.3), 0, 0);
    rotateY(HALF_PI);
    windowQuad(b.d, b.h, floorH);
    pop();
    translate(0, 0, b.d / 2 + 0.3);
    windowQuad(b.w, b.h, floorH);
    pop();
  });
  return { walls, faces };
}

// A rectangle like plane(w, h), but its texture repeats: the facade image has
// 24 floors and 5 columns of windows, each column about 0.8 floors wide
function windowQuad(w, h, floorH) {
  let u = floorH ? w / (5 * floorH * 0.8) : 1;
  let v = floorH ? h / (24 * floorH) : 1;
  let pts = [[-w / 2, -h / 2, 0, 1 - v], [w / 2, -h / 2, u, 1 - v], [w / 2, h / 2, u, 1], [-w / 2, h / 2, 0, 1]];
  beginShape(TRIANGLES);
  for (let k of [0, 1, 2, 0, 2, 3]) {
    normal(0, 0, 1);
    vertex(pts[k][0], pts[k][1], 0, pts[k][2], pts[k][3]); // the bottom row of windows sits on the ground
  }
  endShape();
}

function drawBuildings(bb) {
  model(bb.walls);
  drawTextured(bb.faces);
}

function boxAt(x, y, z, w, h, d) {
  push();
  translate(x, y, z);
  box(w, h, d);
  pop();
}

// A flat rectangle lying on the ground (y is "down" in p5)
function groundPlane(y, x, z, w, d, col) {
  fill(...col);
  push();
  translate(x, y, z);
  rotateX(HALF_PI);
  plane(w, d);
  pop();
}

// Same, given by its edges
function groundRect(x0, x1, z0, z1, col) {
  groundPlane(0, (x0 + x1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(z1 - z0), col);
}

// A thin box from point a to point b (for wires, ribs, branches...)
function beam(a, b, t) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  let len = Math.hypot(dx, dy, dz);
  if (len < 0.001) return;
  push();
  translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  rotateY(atan2(dx, dz));     // turn toward the end point...
  rotateX(acos(dy / len));    // ...and tip the box's y axis onto the line
  box(t, len, t);
  pop();
}

function lerpColorArr(a, b, u) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

// Japanese hip roof: eaves at y = 0, ridge at y = -h.
// The middle ring sits lower than a straight slope would,
// which gives the curved, sagging profile of temple roofs.
function hipRoof(w, d, h) {
  let rl = max(w / 2 - d * 0.4, 0); // half length of the ridge
  let mx = lerp(w / 2, rl, 0.5), mz = d / 4, my = -h * 0.38;
  let A = [-w / 2, 0, d / 2], B = [w / 2, 0, d / 2], C = [w / 2, 0, -d / 2], D = [-w / 2, 0, -d / 2];
  let MA = [-mx, my, mz], MB = [mx, my, mz], MC = [mx, my, -mz], MD = [-mx, my, -mz];
  let R1 = [-rl, -h, 0], R2 = [rl, -h, 0];
  let ctr = [0, -h * 0.3, 0];

  beginShape(TRIANGLES);
  quadFace(A, B, MB, MA, ctr); quadFace(MA, MB, R2, R1, ctr); // front
  quadFace(C, D, MD, MC, ctr); quadFace(MC, MD, R1, R2, ctr); // back
  quadFace(B, C, MC, MB, ctr); tri(MB, MC, R2, ctr);          // right
  quadFace(D, A, MA, MD, ctr); tri(MD, MA, R1, ctr);          // left
  quadFace(A, D, C, B, [0, -h, 0]);                          // underside
  endShape();
}

// A cone with a flat top (rt = 0 makes a pyramid). Base at y = 0.
// col is used with fake shading, so it also looks 3D without lights.
function taper(rb, rt, h, sides, col) {
  let ctr = [0, -h / 2, 0];
  beginShape(TRIANGLES);
  for (let k = 0; k < sides; k++) {
    let a0 = (k / sides) * TWO_PI + PI / sides;
    let a1 = ((k + 1) / sides) * TWO_PI + PI / sides;
    let shadeK = 0.72 + 0.28 * cos((a0 + a1) / 2 - 0.8); // brighter on one side
    fill(col[0] * shadeK, col[1] * shadeK, col[2] * shadeK);
    let b0 = [cos(a0) * rb, 0, sin(a0) * rb], b1 = [cos(a1) * rb, 0, sin(a1) * rb];
    let t0 = [cos(a0) * rt, -h, sin(a0) * rt], t1 = [cos(a1) * rt, -h, sin(a1) * rt];
    quadFace(b0, b1, t1, t0, ctr);
  }
  endShape();
}

// One triangle with a normal pointing away from ctr (needed for lighting)
function tri(a, b, c, ctr) {
  let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  let vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  let mx = (a[0] + b[0] + c[0]) / 3 - ctr[0];
  let my = (a[1] + b[1] + c[1]) / 3 - ctr[1];
  let mz = (a[2] + b[2] + c[2]) / 3 - ctr[2];
  if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
  let len = Math.hypot(nx, ny, nz) || 1;
  normal(nx / len, ny / len, nz / len);
  vertex(...a);
  vertex(...b);
  vertex(...c);
}

function quadFace(a, b, c, d, ctr) {
  tri(a, b, c, ctr);
  tri(a, c, d, ctr);
}

// Building texture: a wall with a grid of lit and dark windows.
// Drawn once in 2D, then reused as an image on many boxes.
function makeFacade(wall, glow, prob) {
  let g = createGraphics(64, 256);
  g.pixelDensity(1);
  g.background(...wall);
  g.noStroke();
  for (let r = 0; r < 24; r++) {
    for (let c = 0; c < 5; c++) {
      if (random() < prob) g.fill(...random(glow));
      else g.fill(wall[0] * 0.6, wall[1] * 0.6, wall[2] * 0.6);
      g.rect(c * 12.8 + 3, r * 10.67 + 3, 6.8, 5.5);
    }
  }
  let img = g.get();
  g.remove();
  return { img, wall };
}

// Vertical neon sign with one character per cell
function makeSign(word, col) {
  let chars = [...word];
  let cell = 48;
  let g = createGraphics(cell, cell * chars.length + 16);
  g.pixelDensity(2);
  g.background(14, 12, 22);
  g.drawingContext.shadowColor = `rgb(${col[0]}, ${col[1]}, ${col[2]})`;
  g.drawingContext.shadowBlur = 10;
  g.noFill();
  g.stroke(...col);
  g.strokeWeight(3);
  g.rect(4, 4, g.width - 8, g.height - 8, 4);
  g.noStroke();
  g.fill(lerp(col[0], 255, 0.6), lerp(col[1], 255, 0.6), lerp(col[2], 255, 0.6));
  g.textFont(JP_SANS);
  g.textStyle(BOLD);
  g.textAlign(CENTER, CENTER);
  g.textSize(32);
  chars.forEach((c, k) => g.text(c, cell / 2, 8 + cell * k + cell / 2));
  let img = g.get();
  let ratio = g.height / g.width;
  g.remove();
  return { img, ratio };
}

// Horizontal shop sign
function makeBanner(word, col) {
  let chars = [...word];
  let g = createGraphics(40 * chars.length + 28, 60);
  g.pixelDensity(2);
  g.background(250, 244, 230);
  g.noStroke();
  g.fill(...col);
  g.rect(0, 0, g.width, 7);
  g.rect(0, g.height - 7, g.width, 7);
  g.fill(30, 24, 26);
  g.textFont(JP_SANS);
  g.textStyle(BOLD);
  g.textAlign(CENTER, CENTER);
  g.textSize(34);
  g.text(word, g.width / 2, g.height / 2 + 1);
  let img = g.get();
  let ratio = g.height / g.width;
  g.remove();
  return { img, ratio };
}

function posMod(a, m) {
  return ((a % m) + m) % m;
}

// ============================================================
// Post-processing shader
// For each city it paints the sky where nothing was drawn (with clouds),
// fades distant things into the haze (fog from the depth buffer),
// and blends the next city in from far to near during a transition.
// Then it adds contrast, vignette, film grain and letterbox bars.
// ============================================================

const POST_VERT = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
varying vec2 vUv;
void main() {
  vUv = aTexCoord;
  gl_Position = vec4(aPosition.xy * 2.0, 0.0, 1.0);
}
`;

const POST_FRAG = `
precision highp float;
varying vec2 vUv;

uniform sampler2D texA;
uniform sampler2D depthA;
uniform sampler2D texB;
uniform sampler2D depthB;
uniform vec3 topA; uniform vec3 horA; uniform vec3 sunColA; uniform vec2 sunPosA;
uniform float fogA; uniform float starsA; uniform float cloudsA;
uniform vec3 topB; uniform vec3 horB; uniform vec3 sunColB; uniform vec2 sunPosB;
uniform float fogB; uniform float starsB; uniform float cloudsB;
uniform float mixAmt;
uniform float black;
uniform float time;
uniform vec2 res;
uniform float near;
uniform float far;
uniform float horizon;  // height of the horizon on screen (0 = bottom, 1 = top)
uniform float viewYaw;  // where the camera points, left/right (radians)
uniform vec2 fov;       // field of view in x and y (radians)

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// Smooth random values, and several layers of them (fbm) for clouds
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int k = 0; k < 4; k++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.0;
    a *= 0.5;
  }
  return s;
}

// Depth buffer values are not linear; this turns them back into distance
float linearDepth(float d) {
  float zn = d * 2.0 - 1.0;
  return 2.0 * near * far / (far + near - zn * (far - near));
}

vec3 shade(sampler2D tex, sampler2D dep, vec3 top, vec3 hor, vec3 sunCol,
           vec2 sunPos, float fog, float stars, float clouds, out float dist) {
  vec2 tuv = vec2(vUv.x, 1.0 - vUv.y);   // framebuffer images are stored top-down
  vec3 col = texture2D(tex, tuv).rgb;
  float d = texture2D(dep, tuv).r;

  vec2 q = (vUv - sunPos) * vec2(res.x / res.y, 1.0);
  float r = length(q);
  float glow = exp(-r * 5.0) * 0.55 + exp(-r * 22.0) * 0.6;
  float disc = smoothstep(0.042, 0.036, r);

  float h = clamp((vUv.y - horizon) / max(1.0 - horizon, 0.25), 0.0, 1.0);
  vec3 sky = mix(hor, top, pow(h, 0.6));

  if (d > 0.99999) {   // nothing drawn here: sky
    dist = far;
    // Direction of this pixel in the world: angle up from the horizon, and around
    float elev = (vUv.y - horizon) * fov.y;
    float az = viewYaw + (vUv.x - 0.5) * fov.x;
    float star = step(0.9975, hash(floor(vec2(az, elev) * res.y / fov.y))) * stars * smoothstep(0.05, 0.4, elev);
    vec3 c = sky + sunCol * (glow + disc) + star;
    if (clouds > 0.0 && elev > 0.0) {
      // A flat layer of clouds seen in perspective: near the horizon the
      // same clouds look smaller and squeezed, like in a real sky
      vec2 p = vec2(az * 3.0, 2.0) / (elev + 0.12);
      p.x += time * 0.03;
      float n = fbm(p);
      float cover = smoothstep(1.0 - clouds, 1.25 - clouds, n) * smoothstep(0.0, 0.15, elev);
      vec3 cc = mix(hor, vec3(1.0), 0.5) * (0.82 + 0.3 * n) + sunCol * glow * 0.9;
      c = mix(c, cc, cover * 0.8);
    }
    return c;
  }
  dist = linearDepth(d);
  float f = 1.0 - exp(-fog * dist);          // more distance, more haze
  vec3 fogCol = hor + sunCol * glow * 0.5;   // haze is brighter near the sun
  return mix(col, fogCol, f);
}

void main() {
  float distA;
  float distB;
  vec3 col = shade(texA, depthA, topA, horA, sunColA, sunPosA, fogA, starsA, cloudsA, distA);

  if (mixAmt > 0.0) {
    vec3 b = shade(texB, depthB, topB, horB, sunColB, sunPosB, fogB, starsB, cloudsB, distB);
    // Far pixels switch first, near ones last: the new city
    // appears on the horizon and comes toward the traveler
    float edge = 1.0 - clamp(distA / 600.0, 0.0, 1.0);
    float w = smoothstep(edge - 0.3, edge + 0.3, mixAmt * 1.6 - 0.3);
    col = mix(col, b, w);
  }

  col = clamp(col, 0.0, 1.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.2);              // gentle contrast
  vec2 c = vUv - 0.5;
  col *= 1.0 - dot(c, c) * 0.9;                                     // vignette
  col += (hash(vUv * res + fract(time) * 97.0) - 0.5) * 0.035;      // film grain
  if (vUv.y < 0.09 || vUv.y > 0.91) col = vec3(0.0);                // letterbox
  col *= 1.0 - black;
  gl_FragColor = vec4(col, 1.0);
}
`;
