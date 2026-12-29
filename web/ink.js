/* Small, reusable ink drawings. Curves use local coordinates and scale with the display. */
(function (M) {
  'use strict';
  const P=M.palette;
  const K = P.ink, F = P.paper, S = P.tone(.76), LINE = P.ink;
  const paths = new Map();
  const TAU = 2 * Math.PI;
  function pen(c) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  function shape(c, d, fill, stroke, w = 1) {
    let p = paths.get(d);
    if (!p) { p = new Path2D(d); paths.set(d, p); }
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(p); }
  }
  function ellipse(c, x, y, rx, ry, fill, stroke, w = 1, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
  }
  function line(c, x, y, x2, y2, color, w = 1) {
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x2, y2);
    c.strokeStyle = color; c.lineWidth = w; c.stroke();
  }
  function pebble(c, x, y, size = 1, angle = 0) {
    c.save();
    c.translate(x, y); c.rotate(angle); c.scale(size, size);
    pen(c);
    if(size>=1) ellipse(c,0,.05,6.6,5.96,P.alpha(1,.82));
    shape(c, 'M-5.35 1.7 C-5.48 -.76 -3.27 -4.6 .25 -4.52 C3.1 -4.67 5.44 -1.02 5.12 2 C4.85 4.49 2.5 4.67 -.63 4.31 C-3.56 4.13 -5.66 3.61 -5.35 1.7Z', P.tone(.29), P.ink, 1.08);
    shape(c, 'M-4.8 1 Q.8 3.48 4.8 -.43 Q5.87 4.92 -.18 4.08 Q-5.21 4 -4.8 1Z', P.tone(.10));
    shape(c, 'M-3.7 .32 Q-2.15 -3.7 .6 -3.55 Q-1.31 -2.28 -3.7 .32Z', P.tone(.76));
    ellipse(c, 1.85, -.9, .56, .63, P.ink);
    ellipse(c, -.32, 1.48, .48, .41, P.mid);
    c.restore();
  }
  function pile(c, x, y, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    pebble(c, 0, -4.4, .69, -.2);
    pebble(c, -5.6, 2.9, .74, .03);
    pebble(c, 5.1, 2.52, .72, .1);
    c.restore();
  }
  function tin(c, x, y, glint = 0, size = 1) {
    c.save(); c.translate(x, y); c.scale(size, size); pen(c);
    shape(c, 'M-15 -10 L-15 10 C-15 17 15 17 15 10 L15 -10Z', P.tone(.18), K, 1.2);
    shape(c, 'M-14.6 -8 L-14.5 9.8 Q-13.2 13.2 -9.1 13.1 L-9.1 -5.9Z', P.tone(.29));
    shape(c, 'M11 -6 L11 12.4 Q14.7 11.3 14.5 9.4 L14.5 -8Z', P.tone(.10));
    shape(c, 'M-14.43 -7.4 C-9.43 -1.36 10.7 -2.24 14.47 -7.6 M-14.55 9.16 C-12.43 14.82 11.75 15.13 14.55 9.16', null, P.paper, 1.26);
    shape(c, 'M-12 -2.8 L-12.1 7 M-10.45 -2 L-10.5 3.43 M12.93 -2.2 L12.86 6', null, P.tone(.18), .44);
    ellipse(c, 0, -9.7, 15.16, 5.25, P.tone(.76), K, 1.16);
    ellipse(c, -.04, -9.76, 12.53, 3.56, P.mid, K, .78);
    ellipse(c, 1.2, -9.29, 9.3, 2.38, S, P.ink, .55);
    ellipse(c, 3.6, -9.7, 3.81, 1.48, F, K, .55);
    ellipse(c, 4.97, -9.7, 1.69, .78, P.ink);
    shape(c, 'M-6.5 6 Q-7 4 -6 2 L-6 -.1 Q-5.8 -1.5 -4.8 -.7 L-2.8 1 Q0 .38 2.7 1.1 L4.9 -.63 Q6.3 -1.36 6.1 .26 L6.1 2.4 Q7.44 6.51 5 8.71 Q.7 11.36 -4.17 9 Q-6.38 8.06 -6.5 6Z', F);
    ellipse(c, -2.67, 4.79, .7, .94, K); ellipse(c, 2.42, 4.84, .68, .9, K);
    shape(c, 'M-.8 5.8 Q-.13 5.5 .76 5.8 L.05 6.45 Z', K);
    shape(c, 'M0 6.3 Q-.4 7.35 -1.52 7 M.06 6.3 Q.42 7.28 1.47 7.08', null, K, .52);
    if (glint) {
      const r = 1.5 * Math.sin(glint);
      for (const [a,b,d,e] of [[-14,-21,-17,-26],[-5,-23,-5.7,-31],[3,-23,4,-34],[12,-21,15,-25]]) {
        line(c, a, b, d, e - r, P.ink, .8);
      }
    }
    c.restore();
  }

  M.ink={ pen, line, ellipse, shape, pebble, pile, tin };
})(window.Muchi);
