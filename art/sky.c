// Bakes the skies of the game: a table of clear-sky light (Rayleigh, Mie, ozone, with multiple scattering) and a picture of volumetric clouds.
//   gcc -O3 -march=native -ffast-math -fopenmp sky.c -lm -o sky && ./sky <name> <sunx> <suny> <sunz> <E0> <cover> <seed> <mie> <W> <H>
// writes <name>.sky.json (sun light, ambient light as spherical harmonics), <name>.sky.f32 (LUT 128x128 RGB) and <name>.cloud.rgba (premultiplied, sqrt-coded, divided by the "peak" in the json)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { double x, y, z; } V; typedef double D;
static V v(D a, D b, D c) { V r = { a, b, c }; return r; } static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); } static V mul(V a, D k) { return v(a.x * k, a.y * k, a.z * k); } static V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); } static D dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static V norm(V a) { return mul(a, 1 / sqrt(dot(a, a))); } static V ex(V a) { return v(exp(-a.x), exp(-a.y), exp(-a.z)); }
static D cl(D x, D a, D b) { return x < a ? a : x > b ? b : x; } static D ss(D a, D b, D x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } static D mix(D a, D b, D t) { return a + (b - a) * t; }
#define RG 6360e3
#define RT 6460e3
static D MIE = 1; static const V BR = { 5.802e-6, 13.558e-6, 33.1e-6 }, BO = { .650e-6, 1.881e-6, .085e-6 }; static V GA = { .24, .21, .16 };
static void med(D h, V *sr, D *sm, V *ext) { if (h < 0) h = 0; D r = exp(-h / 8000), m = exp(-h / 1200) * MIE, o = fmax(0, 1 - fabs(h - 25000) / 15000); *sr = mul(BR, r); *sm = 3.996e-6 * m; *ext = add(add(*sr, v(4.44e-6 * m, 4.44e-6 * m, 4.44e-6 * m)), mul(BO, o)); }
static D hit(D r, D mu, D R) { D d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + sqrt(d); } static D gnd(D r, D mu) { D d = r * r * (mu * mu - 1) + RG * RG; if (d < 0 || mu > 0) return -1; return -r * mu - sqrt(d); }
#define TN 128
static V TL[TN][TN * 2]; static V trans0(D r, D mu) { D L = hit(r, mu, RT), t = 0; V o = v(0, 0, 0); int n = 60; for (int i = 0; i < n; i++) { D t1 = L * pow((i + 1.) / n, 2), d = t1 - t, m = (t + t1) / 2, rr = sqrt(r * r + m * m + 2 * r * mu * m); V a, e; D s; med(rr - RG, &a, &s, &e); o = add(o, mul(e, d)); t = t1; } return ex(o); }
static V trans(D r, D mu) { D a = cl(sqrt(cl((r - RG) / (RT - RG), 0, 1)) * (TN - 1), 0, TN - 1.001), b = cl((mu + .25) / 1.25 * (TN * 2 - 1), 0, TN * 2 - 1.001); int i = a, j = b; a -= i; b -= j; return add(mul(add(mul(TL[i][j], 1 - b), mul(TL[i][j + 1], b)), 1 - a), mul(add(mul(TL[i + 1][j], 1 - b), mul(TL[i + 1][j + 1], b)), a)); }
static V sunT(D r, D mu) { D h = sqrt(fmax(0, 1 - RG * RG / (r * r))); return mul(trans(r, mu), ss(-h - .006, -h + .006, mu)); }
#define MN 32
static V ML[MN][MN]; static V ms(D r, D mu) { D a = cl((r - RG) / (RT - RG) * (MN - 1), 0, MN - 1.001), b = cl((mu + 1) / 2 * (MN - 1), 0, MN - 1.001); int i = a, j = b; a -= i; b -= j; return add(mul(add(mul(ML[i][j], 1 - b), mul(ML[i][j + 1], b)), 1 - a), mul(add(mul(ML[i + 1][j], 1 - b), mul(ML[i + 1][j + 1], b)), a)); }
static D pr(D c) { return 3 / (16 * M_PI) * (1 + c * c); } static D pm(D c) { D g = .8; return 3 / (8 * M_PI) * (1 - g * g) * (1 + c * c) / ((2 + g * g) * pow(1 + g * g - 2 * g * c, 1.5)); }
// light arriving along a ray from height r in direction d, up to distance lim (<0: no limit); T gets what is left of the light from behind
static V scat(D r, V d, V s, D lim, int iso, V *Tout, V *fms) {
  D mu = d.y, L = gnd(r, mu); int g = L > 0; if (!g) L = hit(r, mu, RT); if (lim > 0 && lim < L) { L = lim; g = 0; } V T = v(1, 1, 1), S = v(0, 0, 0), F = v(0, 0, 0); D c = dot(d, s), t = 0; int n = iso ? 20 : 48;
  for (int i = 0; i < n; i++) { D t1 = L * pow((i + 1.) / n, 2), dt = t1 - t, m = (t + t1) / 2, rr = sqrt(r * r + m * m + 2 * r * mu * m), ms0 = (r * s.y + m * c) / rr; V sr, e; D sm; med(rr - RG, &sr, &sm, &e); V st = sunT(rr, ms0), tr = ex(mul(e, dt)), ph = iso ? mul(add(sr, v(sm, sm, sm)), 1 / (4 * M_PI)) : add(mul(sr, pr(c)), v(sm * pm(c), sm * pm(c), sm * pm(c))), sc = add(sr, v(sm, sm, sm)); V q = had(ph, st); if (!iso) q = add(q, had(sc, ms(rr, ms0)));
    V w = v((1 - tr.x) / fmax(e.x, 1e-12), (1 - tr.y) / fmax(e.y, 1e-12), (1 - tr.z) / fmax(e.z, 1e-12)); S = add(S, had(T, had(q, w))); F = add(F, had(T, had(sc, w))); T = had(T, tr); t = t1; }
  if (g) { V p = v(d.x * L, r + d.y * L, d.z * L); D m = dot(norm(p), s); S = add(S, mul(had(had(T, GA), sunT(RG + 1, m)), fmax(m, 0) / M_PI)); } if (Tout) *Tout = T; if (fms) *fms = F; return S;
}
static void tables(void) {
  for (int i = 0; i < TN; i++) for (int j = 0; j < TN * 2; j++) { D a = (D)i / (TN - 1); TL[i][j] = trans0(RG + 1 + a * a * (RT - RG - 2), -.25 + 1.25 * j / (TN * 2 - 1)); }
#pragma omp parallel for
  for (int i = 0; i < MN; i++) for (int j = 0; j < MN; j++) { D r = RG + 10 + (RT - RG - 20) * i / (MN - 1), m = -1 + 2. * j / (MN - 1); V s = v(sqrt(fmax(0, 1 - m * m)), m, 0), S = v(0, 0, 0), F = S; int n = 128; for (int k = 0; k < n; k++) { D y = 1 - 2 * (k + .5) / n, a = k * 2.399963, q = sqrt(1 - y * y); V f; S = add(S, scat(r, v(q * cos(a), y, q * sin(a)), s, -1, 1, 0, &f)); F = add(F, f); } S = mul(S, 1. / n); F = mul(F, 1. / n); ML[i][j] = v(S.x / (1 - F.x), S.y / (1 - F.y), S.z / (1 - F.z)); }
}
// ---- noise
#define N 128
static float NA[N][N][N], NB[N][N][N]; static unsigned H(unsigned x, unsigned y, unsigned z, unsigned s) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); } static D hf(unsigned h) { return (h & 0xffffff) / 16777216.; }
static D worley(D x, D y, D z, int f, unsigned s) { x *= f; y *= f; z *= f; int a = floor(x), b = floor(y), c = floor(z); D m = 9; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) for (int k = -1; k < 2; k++) { int X = a + i, Y = b + j, Z = c + k; unsigned h = H((X + f) % f, (Y + f) % f, (Z + f) % f, s); D dx = X + hf(h) - x, dy = Y + hf(h * 31 + 7) - y, dz = Z + hf(h * 57 + 13) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - fmin(1, sqrt(m)); }
static D grad(unsigned h, D x, D y, D z) { h &= 15; D u = h < 8 ? x : y, w = h < 4 ? y : h == 12 || h == 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -w : w); }
static D perlin(D x, D y, D z, int f, unsigned s) { x *= f; y *= f; z *= f; int a = floor(x), b = floor(y), c = floor(z); x -= a; y -= b; z -= c; D u = x * x * x * (x * (x * 6 - 15) + 10), w = y * y * y * (y * (y * 6 - 15) + 10), q = z * z * z * (z * (z * 6 - 15) + 10), r = 0; for (int i = 0; i < 8; i++) { int I = i & 1, J = i >> 1 & 1, K = i >> 2; r += grad(H((a + I) % f, (b + J) % f, (c + K) % f, s), x - I, y - J, z - K) * (I ? u : 1 - u) * (J ? w : 1 - w) * (K ? q : 1 - q); } return r; }
static void noises(unsigned s) {
#pragma omp parallel for
  for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) for (int k = 0; k < N; k++) { D x = (i + .5) / N, y = (j + .5) / N, z = (k + .5) / N, p = 0, a = 1, w = 0; for (int f = 4; f <= 64; f *= 2) { p += a * perlin(x, y, z, f, s); w += a; a *= .5; } p = cl(p / w * 1.6 + .5, 0, 1); D w1 = worley(x, y, z, 4, s) * .625 + worley(x, y, z, 8, s) * .25 + worley(x, y, z, 16, s) * .125; NA[i][j][k] = cl(mix(w1, 1, p) * 1.0, 0, 1) * .55 + w1 * .45; NB[i][j][k] = worley(x, y, z, 6, s + 9) * .55 + worley(x, y, z, 12, s + 9) * .28 + worley(x, y, z, 24, s + 9) * .17; }
}
static D tri(float A[N][N][N], D x, D y, D z) { x *= N; y *= N; z *= N; D a = floor(x), b = floor(y), c = floor(z), u = x - a, w = y - b, q = z - c; int i = ((long)a) & (N - 1), j = ((long)b) & (N - 1), k = ((long)c) & (N - 1), I = (i + 1) & (N - 1), J = (j + 1) & (N - 1), K = (k + 1) & (N - 1); return (A[i][j][k] * (1 - u) + A[I][j][k] * u) * (1 - w) * (1 - q) + (A[i][J][k] * (1 - u) + A[I][J][k] * u) * w * (1 - q) + (A[i][j][K] * (1 - u) + A[I][j][K] * u) * (1 - w) * q + (A[i][J][K] * (1 - u) + A[I][J][K] * u) * w * q; }
static D COVER = .3, B0 = 1050, B1 = 1620; static unsigned SEED = 1;
static D pn(D x, D y, D z, unsigned s) { const int P = 1 << 16; return perlin((x + P / 2) / P, y / P, (z + P / 2) / P, P, s); }
static D dens(V p, int fine) {
  D h = p.y, x = p.x, z = p.z; if (h < B0 || h > B1) return 0; D t = (h - B0) / (B1 - B0);
  D c = 0, a = 1, W = 0; x += 260 * pn(x / 700., .5, z / 700., SEED + 31) + 90 * pn(x / 240., h / 240., z / 240., SEED + 32); z += 260 * pn(x / 700. + 9, .5, z / 700., SEED + 33) + 90 * pn(x / 240. + 5, h / 240., z / 240., SEED + 34); D fx = x / 1750., fz = z / 1750.; for (int i = 0; i < 4; i++) { c += a * pn(fx, .5 + i, fz, SEED + i); W += a; a *= .5; fx *= 2.03; fz *= 2.03; } c = c / W * 1.45 + .5;
  D big = pn(x / 15000., .5, z / 15000., SEED + 77) * .5; D inland = ss(-9000, 9000, x * .45 - z * .9) * .16 - .10; D cov = COVER + big * .30 + inland; c = cl((c - (1 - cov)) / .36, 0, 1); if (c <= .04) return 0; c = pow((c - .04) / .96, .75);
  D top = .12 + .88 * c; if (t > top) return 0; D shape = ss(0, .06, t) * (1 - ss(.30, 1, t / top)); D n = tri(NA, x / 1100, h / 1100, z / 1100) * .7 + tri(NA, x / 430 + .4, h / 430, z / 430) * .3; D d = c * shape * 1.35 + (n - .60) * 2.0 - .34; if (d <= 0) return 0;
  if (fine) { D e = tri(NB, x / 520, h / 520, z / 520) * .6 + tri(NB, x / 150 + .3, h / 150, z / 150) * .4; D e2 = tri(NB, x / 61 + .7, h / 61, z / 61); d -= (t < .12 ? mix(.3, .8, t / .12) : .8) * (1 - e) * (1.15 - cl(d * 1.1, 0, 1)); d -= .42 * (1 - e2) * (1 - cl(d * 1.6, 0, 1)); if (d <= 0) return 0; } d = cl(d * 1.25, 0, 1); return d * (.2 + .8 * d);
}
static D hg(D c, D g) { return (1 - g * g) / (4 * M_PI * pow(1 + g * g - 2 * g * c, 1.5)); }
int main(int n, char **a) {
  const char *nm = a[1]; V s = norm(v(atof(a[2]), atof(a[3]), atof(a[4]))); D E0 = atof(a[5]); COVER = atof(a[6]); SEED = atoi(a[7]); MIE = atof(a[8]); int W = atoi(a[9]), HH = atoi(a[10]); tables(); char f[200]; D r0 = RG + 30; V sE = mul(sunT(r0, s.y), E0);
  static float L[128][128][3]; V up = v(0, 0, 0); D az0 = atan2(s.x, s.z);
#pragma omp parallel for
  for (int j = 0; j < 128; j++) for (int i = 0; i < 128; i++) { D el = pow(j / 127., 2) * M_PI / 2 + .0006, q = pow(i / 127., 2) * M_PI + az0; V d = v(sin(q) * cos(el), sin(el), cos(q) * cos(el)); V c = mul(scat(r0, d, s, -1, 0, 0, 0), E0); L[j][i][0] = c.x; L[j][i][1] = c.y; L[j][i][2] = c.z; }
  sprintf(f, "%s.sky.f32", nm); FILE *o = fopen(f, "wb"); fwrite(L, 1, sizeof L, o); fclose(o);
  for (int j = 0; j < 32; j++) for (int i = 0; i < 64; i++) { D y = (j + .5) / 32, q = (i + .5) / 64 * 2 * M_PI, c = sqrt(1 - y * y); up = add(up, mul(scat(r0, v(sin(q) * c, y, cos(q) * c), s, -1, 0, 0, 0), E0 * y * 2 * M_PI / 2048)); }
  noises(SEED); float *C = malloc(sizeof(float) * W * HH * 4); V amb = mul(up, 1 / M_PI); static const D sig = .030;
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < HH; j++) for (int i = 0; i < W; i++) { D y = pow((j + .5) / HH, 2), q = ((i + .5) / W - .5) * 2 * M_PI, c = sqrt(1 - y * y); V d = v(sin(q) * c, y, cos(q) * c); float *P = C + (j * W + i) * 4; P[0] = P[1] = P[2] = P[3] = 0; D ct = dot(d, s);
    // the earth is round: the height of a point t metres away is t*y + t*t*c*c/(2R)
    D ka = c * c / (2 * RG), t0 = (-y + sqrt(y * y + 4 * ka * B0)) / (2 * ka), t1 = (-y + sqrt(y * y + 4 * ka * B1)) / (2 * ka); if (t0 > 60000) continue; if (t1 > t0 + 14000) t1 = t0 + 14000; int S = 150; D dt = (t1 - t0) / S; if (dt > 45) { S = fmin(420, (t1 - t0) / 45); dt = (t1 - t0) / S; } D T = 1; V R = v(0, 0, 0); D dm = 0, dw = 0; D jit = hf(H(i, j, 5, 3));
    for (int k = 0; k < S && T > .004; k++) { D t = t0 + (k + jit) * dt; V p = v(d.x * t, t * y + ka * t * t, d.z * t); D de = dens(p, 1); if (de <= .002) continue; D od = 0, st = 22; V l = p; for (int m = 0; m < 9; m++) { l = add(l, mul(s, st)); od += dens(l, m < 4) * st; st *= 1.55; } od *= sig; D h = cl((p.y - B0) / (B1 - B0), 0, 1), li = 0, aa = 1, bb = 1, cc = 1; for (int m = 0; m < 4; m++) { li += aa * exp(-od * bb) * mix(hg(ct, .75 * cc), hg(ct, -.25 * cc), .35); aa *= .62; bb *= .38; cc *= .5; } li *= 1.0 - .55 * exp(-de * 5.) * (1 - .5 * fmax(0, ct));
      V sl = mul(sE, li * 3.0); V am = add(mul(amb, .42 + .68 * h), mul(had(sE, GA), .10 * s.y * (1 - h) + .03)); V src = add(sl, mul(am, .9)); D ex1 = exp(-de * sig * dt), w = T * (1 - ex1); R = add(R, mul(src, w)); dm += t * w; dw += w; T *= ex1; }
    if (dw > 0) { V Ta, in = mul(scat(r0, d, s, dm / dw, 0, &Ta, 0), E0 * (1 - T)); P[0] = R.x * Ta.x + in.x; P[1] = R.y * Ta.y + in.y; P[2] = R.z * Ta.z + in.z; P[3] = 1 - T; } 
    // a high, thin veil of cirrus
    { D tc = 9000 / fmax(y, .02); D x = d.x * tc / 9000, z = d.z * tc / 9000; if (y > .03) { D wx = x * 1.6 + z * .5, wz = (z * 1.6 - x * .5) * 3.2; D u = 0, am2 = 1; D qx = wx, qz = wz; for (int m = 0; m < 6; m++) { u += am2 * pn(qx + .7 * u, .3 + m, qz, SEED + 40 + m); am2 *= .55; qx *= 2.1; qz *= 1.9; } D m2 = pn(x * .5, .3, z * .5, SEED + 60) + .02; D v2 = ss(.02, .75, u * .8 + .12) * ss(-.12, .35, m2) * .17 * ss(.03, .2, y); D A = P[3]; V cc = mul(add(mul(sE, .16 + .25 * hg(ct, .7)), mul(amb, .8)), v2 * (1 - A)); V Ta; scat(r0, d, s, tc, 0, &Ta, 0); P[0] += cc.x * Ta.x; P[1] += cc.y * Ta.y; P[2] += cc.z * Ta.z; P[3] = A + (1 - A) * v2 * (Ta.x + Ta.y + Ta.z) / 3; } } }
  // ambient light with the clouds in it, plus the light thrown back by the ground
  D sh[9][3]; memset(sh, 0, sizeof sh); V gr = mul(had(GA, add(mul(sE, fmax(s.y, 0)), up)), 1 / M_PI); int M = 20000; for (int k = 0; k < M; k++) { D y = 1 - 2 * (k + .5) / M, q = k * 2.399963, c = sqrt(1 - y * y); V d = v(c * cos(q), y, c * sin(q)), c3 = gr; if (y > 0) { c3 = mul(scat(r0, d, s, -1, 0, 0, 0), E0); int J = cl(sqrt(y) * HH, 0, HH - 1), I = cl((atan2(d.x, d.z) / (2 * M_PI) + .5) * W, 0, W - 1); float *P = C + (J * W + I) * 4; c3 = add(mul(c3, 1 - P[3]), v(P[0], P[1], P[2])); D m = 6 * (sE.x + sE.y + sE.z) / 3 / M_PI; c3 = v(fmin(c3.x, m), fmin(c3.y, m), fmin(c3.z, m)); }
    D b[9] = { .282095, .488603 * d.y, .488603 * d.z, .488603 * d.x, 1.092548 * d.x * d.y, 1.092548 * d.y * d.z, .315392 * (3 * d.z * d.z - 1), 1.092548 * d.x * d.z, .546274 * (d.x * d.x - d.y * d.y) }; for (int i = 0; i < 9; i++) { sh[i][0] += c3.x * b[i] * 4 * M_PI / M; sh[i][1] += c3.y * b[i] * 4 * M_PI / M; sh[i][2] += c3.z * b[i] * 4 * M_PI / M; } }
  D pk = 0; { int c = 0; static long hist[4096]; D top = 40 * (sE.x + sE.y + sE.z) / 3; for (int i = 0; i < W * HH; i++) if (C[i * 4 + 3] > .01) { D m = fmax(C[i * 4], fmax(C[i * 4 + 1], C[i * 4 + 2])); hist[(int)cl(m / top * 4095, 0, 4095)]++; c++; } long q = 0; int b = 4095; while (b > 1 && q < c * .0004) q += hist[b--]; pk = (b + 1) / 4095. * top; }
  unsigned char *B = malloc((size_t)W * HH * 4); for (int i = 0; i < W * HH; i++) { for (int k = 0; k < 3; k++) B[i * 4 + k] = cl(sqrt(C[i * 4 + k] / pk) * 255 + hf(H(i, k, 1, 1)), 0, 255); B[i * 4 + 3] = cl(C[i * 4 + 3] * 255 + .5, 0, 255); } sprintf(f, "%s.cloud.rgba", nm); o = fopen(f, "wb"); fwrite(B, 1, W * HH * 4, o); fclose(o);
  sprintf(f, "%s.sky.json", nm); o = fopen(f, "w"); fprintf(o, "{\"dir\":[%.4f,%.4f,%.4f],\"sun\":[%.4f,%.4f,%.4f],\"sky\":[%.4f,%.4f,%.4f],\"ground\":[%.4f,%.4f,%.4f],\"peak\":%.4f,\"sh\":[", s.x, s.y, s.z, sE.x, sE.y, sE.z, up.x, up.y, up.z, gr.x, gr.y, gr.z, pk); for (int i = 0; i < 9; i++) fprintf(o, "%s[%.4f,%.4f,%.4f]", i ? "," : "", sh[i][0], sh[i][1], sh[i][2]); fprintf(o, "]}\n"); fclose(o); return 0;
}
