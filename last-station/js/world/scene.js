import { doorwayPassengers, doorwayVisibility, trainMotion } from './motion.js';
const coats = ['#c68e71', '#829aa6', '#a3a17d', '#8c7b99', '#9b6f66', '#85a59d', '#ddad78', '#637681'];
const skins = ['#daa98e', '#c89278', '#edbca0', '#8b655a'];
const hairs = ['#2c2934', '#4b3933', '#6b5648', '#94917b'];
const colorCache = new Map();
function parseColor(color) {
    const cached = colorCache.get(color);
    if (cached)
        return cached;
    const hex = color.replace('#', '');
    const out = [Number.parseInt(hex.slice(0, 6), 16), hex.length === 8 ? Number.parseInt(hex.slice(6), 16) / 255 : 1];
    colorCache.set(color, out);
    return out;
}
export class MetroScene extends Phaser.Scene {
    readSceneState;
    background;
    backgroundPeople;
    lamps;
    train;
    foreground;
    dust;
    hud;
    hudText;
    paint;
    timeSeconds = 0;
    status = '';
    lastHud = '';
    reducedMotion;
    wasReducedMotion = false;
    rendered = false;
    particles = Array.from({ length: 40 }, (_, i) => ({ x: (i * 113) % 640, y: (i * 71) % 360, r: (i % 3) + 1, s: (i % 4 + 1) * .1 }));
    constructor(readSceneState) {
        super({ key: 'MetroStation' });
        this.readSceneState = readSceneState;
    }
    create() {
        this.background = this.add.graphics().setDepth(0);
        this.lamps = this.add.graphics().setDepth(.7);
        this.backgroundPeople = this.add.graphics().setDepth(1.5);
        this.train = this.add.graphics().setDepth(2);
        this.foreground = this.add.graphics().setDepth(3);
        this.dust = this.add.graphics().setDepth(4);
        this.hud = this.add.graphics().setDepth(5);
        this.hudText = this.add.text(25, 17, '', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#dfcba8' }).setDepth(6);
        this.paint = this.background;
        this.station();
        this.paint = this.hud;
        this.R(12, 12, 173, 24, '#0a1a25');
        this.R(14, 14, 169, 20, '#243a41');
        this.R(14, 14, 169, 1, '#61706a');
        this.reducedMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
    }
    R(x, y, w, h, color, opacity = 1) {
        const [rgb, alpha] = parseColor(color);
        this.paint.fillStyle(rgb, alpha * opacity).fillRect(Math.round(x), Math.round(y), Math.max(0, Math.ceil(w)), Math.max(0, Math.ceil(h)));
    }
    T(content, x, y, color = '#c6bc9f', size = 10) {
        // Called during static station construction; these texts stay below the arriving train.
        this.add.text(x, y - size, content, { fontFamily: 'monospace', fontSize: `${size}px`, fontStyle: 'bold', color }).setDepth(1);
    }
    pixelPerson(x, foot, seed, mode = 0, scale = 1, direction = 1, shadow = true, opacity = 1) {
        const walking = mode !== 0;
        const stride = walking ? Math.sin(this.timeSeconds * 6 + seed) : 0;
        const lift = walking ? Math.abs(stride) * 1.45 : 0;
        const R = (rx, ry, w, h, color) => this.R(x + rx * scale, foot + (ry - lift) * scale, w * scale, h * scale, color, opacity);
        const coat = coats[seed % coats.length], skin = skins[seed % skins.length], hair = hairs[seed % hairs.length];
        if (shadow)
            this.R(x - 7 * scale, foot + 1, 15 * scale, 2 * scale, '#111c2688', opacity);
        R(-4, -29, 8, 8, hair);
        R(-4, -24, 8, 8, skin);
        R(-6, -17, 12, 12, coat);
        R(-5, -16, 10, 2, '#d2c7ab44');
        R(-7, -15 + stride * 1.65, 3, 11, coat);
        R(4, -15 - stride * 1.65, 3, 11, coat);
        R(-5, -5, 4, 6 + stride * 1.8, '#303c48');
        R(1, -5, 4, 6 - stride * 1.8, '#303c48');
        R(-6, -1 + stride * 1.8, 5, 2, '#1b2831');
        R(1, -1 - stride * 1.8, 5, 2, '#1b2831');
        R(direction > 0 ? 1 : -3, -20, 2, 2, '#392f2a');
        if (seed % 7 === 0) {
            R(direction > 0 ? 5 : -9, -10, 4, 8, '#80684c');
            R(direction > 0 ? 6 : -8, -9, 2, 5, '#c2aa76');
        }
        if (seed % 5 === 0)
            R(-4, -17, 8, 2, '#bc966c');
    }
    update(_time, delta) {
        const reduced = this.reducedMotion?.matches === true;
        const s = this.readSceneState();
        const hud = `ДЕНЬ ${String(Math.min(7, s.day)).padStart(2, '0')}   ЖИТЕЛИ ${s.pop}`;
        if (hud !== this.lastHud) {
            this.hudText.setText(hud);
            this.lastHud = hud;
        }
        // Reduced motion renders a stationary train and passengers once. The HUD
        // stays live, and changing the system preference resumes the timeline.
        if (reduced && this.rendered && this.wasReducedMotion)
            return;
        if (!reduced)
            this.timeSeconds += Math.min(Math.max(delta, 0) / 1000, .05);
        const time = reduced ? 0 : this.timeSeconds;
        const motion = trainMotion(time, reduced);
        const { phase, x, open, stopped, status } = motion;
        this.wasReducedMotion = reduced;
        this.rendered = true;
        if (status !== this.status) {
            this.status = status;
            const el = document.getElementById('trainStatus');
            if (el)
                el.textContent = status;
        }
        this.paint = this.lamps;
        this.paint.clear();
        for (let lamp = 55; lamp < 640; lamp += 170) {
            // Continuous low-contrast light response instead of binary flicker.
            const glow = reduced ? 1 : .78 + .22 * Math.sin(time * .8 + lamp);
            this.R(lamp - 17, 50, 34, 2, '#a3a58b');
            this.R(lamp - 17, 50, 34, 2, '#f0d9a3', glow);
            this.R(lamp - 25, 52, 50, 3, '#e8ca8a33', glow);
        }
        this.paint = this.backgroundPeople;
        this.paint.clear();
        for (let i = 0; i < 8; i++) {
            const xx = 76 + i * 73 + Math.sin(time * .2 + i) * 4;
            this.pixelPerson(xx, 246, i + 15, 0, .76, i % 2 ? 1 : -1);
        }
        this.paint = this.train;
        this.paint.clear();
        this.trainRender(x, open, stopped);
        this.paint = this.foreground;
        this.paint.clear();
        const crowd = Array.from({ length: 12 }, (_, i) => {
            const direction = i % 2 ? 1 : -1;
            const speed = 9 + (i % 4) * 3.4;
            return { x: ((i * 57 + 26 + time * speed * direction) % 680 + 680) % 680 - 20, foot: 260 + i % 3 * 5, seed: i + 2, scale: .93 + i % 3 * .04, direction, walking: !reduced };
        });
        if (!reduced)
            crowd.push(...doorwayPassengers(phase));
        // Feet are the depth key: nearer travelers occlude farther ones correctly.
        crowd.sort((a, b) => a.foot - b.foot);
        for (const p of crowd) {
            const visibility = doorwayVisibility(p.foot);
            if (visibility > 0)
                this.pixelPerson(p.x, p.foot, p.seed, p.walking ? 1 : 0, p.scale, p.direction, p.foot >= 247, visibility);
        }
        this.paint = this.dust;
        this.paint.clear();
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i], py = (p.y + time * p.s * 12) % 360;
            this.R(p.x, py, p.r, p.r, i % 2 ? '#afa17f44' : '#afa17f33');
        }
    }
    station() {
        this.R(0, 0, 640, 360, '#111c26');
        this.R(0, 0, 640, 42, '#0b1521');
        for (let i = 0; i < 640; i += 32) {
            this.R(i, 38, 30, 3, '#293e4a');
            this.R(i + 4, 43, 22, 1, '#6a7169');
        }
        ;
        this.R(0, 44, 640, 213, '#2b3941');
        for (let y = 54; y < 250; y += 20)
            for (let x = (y / 20 | 0) % 2 ? 0 : -20; x < 640; x += 43) {
                this.R(x, y, 41, 18, ((x + y) % 7 === 0) ? '#314751' : '#31414a');
                this.R(x + 1, y + 1, 39, 16, ((x + y) % 7 === 0) ? '#344651' : '#354650');
            }
        for (let i = 0; i < 5; i++) {
            let x = 4 + i * 142;
            this.R(x, 49, 14, 204, '#1b2a33');
            this.R(x + 3, 52, 7, 202, '#4c5c5b');
            this.R(x - 3, 245, 19, 10, '#17212a');
            this.R(x - 4, 60, 20, 5, '#344854');
        }
        // tunnel advertisements
        this.R(144, 96, 77, 68, '#1b2c33');
        this.R(150, 102, 65, 56, '#82695f');
        this.R(154, 107, 57, 48, '#dbc7a0');
        this.R(154, 142, 57, 13, '#5d757a');
        this.T('ВМЕСТЕ', 160, 123, '#5a6263', 10);
        this.T('ВЫЖИВЕМ', 158, 136, '#8b5c50', 7);
        this.R(410, 76, 145, 57, '#101b26');
        this.R(414, 81, 137, 48, '#28444a');
        this.R(417, 84, 131, 42, '#15333b');
        this.T('СЕВЕРНАЯ', 433, 106, '#e7c994', 17);
        this.T('ПЛАТФОРМА  1', 432, 118, '#9fb6b4', 7);
        // overhead cables, broken lights
        this.R(0, 36, 640, 3, '#10151e');
        this.R(0, 55, 640, 1, '#8d8060');
        for (let x = 55; x < 640; x += 170) {
            this.R(x - 3, 39, 6, 7, '#282e31');
            this.R(x - 22, 46, 44, 4, '#b9ba9b');
            this.R(x - 17, 50, 34, 2, (Math.sin(this.timeSeconds * 1.6 + x) < -.9) ? '#5c6561' : '#e6d5a3');
            this.R(x - 26, 54, 54, 4, '#c4ad6c22');
        }
        this.R(0, 247, 640, 26, '#4a4b49');
        this.R(0, 247, 640, 4, '#c5a573');
        for (let x = 0; x < 640; x += 31)
            this.R(x, 263, 29, 2, '#303c3d');
        this.R(0, 273, 640, 8, '#242f39');
        for (let x = 0; x < 640; x += 24) {
            this.R(x, 280, 22, 3, '#b4a287');
        }
        this.R(0, 285, 640, 75, '#141b27');
        for (let x = 0; x < 640; x += 45) {
            this.R(x, 287, 31, 68, '#1c2931');
            this.R(x + 2, 296, 27, 4, '#37434a');
            this.R(x + 2, 337, 27, 3, '#3c4749');
        }
        this.R(0, 306, 640, 3, '#64706c');
        this.R(0, 337, 640, 4, '#57645e');
        for (let x = 0; x < 640; x += 50) {
            this.R(x, 301, 11, 9, '#2f3535');
            this.R(x + 4, 332, 9, 7, '#262d31');
        }
        // Subtle tiled wear and directional safety markings on the existing platform.
        for (let x = 16; x < 640; x += 47) {
            this.R(x, 254, 20, 1, '#74736a');
            this.R(x + 5, 259, 7, 1, '#2e3c40');
        }
        for (let x = 20; x < 620; x += 80) {
            this.R(x, 275, 12, 2, '#9f8961');
            this.R(x + 2, 273, 10, 2, '#b9a57a');
        }
        this.R(0, 282, 640, 2, '#1b232c');
        // boarding sign platform edge
        for (let x = 0; x < 640; x += 40)
            this.R(x, 266, 22, 5, '#c2aa76');
        // camp foreground after train
        this.R(12, 223, 70, 8, '#4e665f');
        this.R(8, 216, 80, 7, '#27333d');
        this.R(25, 195, 36, 20, '#655d4c');
        this.R(29, 199, 28, 14, '#9c785f');
        this.R(22, 210, 44, 6, '#4a554e');
        this.R(82, 229, 23, 23, '#596158');
        this.R(88, 234, 11, 10, '#344541');
        this.R(554, 216, 47, 32, '#505a4c');
        this.R(559, 222, 37, 17, '#6a7a64');
        this.R(553, 246, 48, 6, '#292f33');
    }
    trainRender(trainX, opened, lights) {
        let x = Math.round(trainX), y = 139;
        const width = 590;
        this.R(x - 5, y + 8, width + 7, 113, '#171e28');
        this.R(x, y + 5, width, 101, '#9aa39f');
        this.R(x + 5, y + 10, width - 10, 87, '#bdc0b3');
        this.R(x + 2, y + 77, width - 4, 12, '#995d55');
        this.R(x + 2, y + 88, width - 4, 5, '#e0b174');
        this.R(x, y + 98, width, 10, '#303d42');
        this.R(x, y + 108, width, 5, '#1a222b');
        this.R(x + 16, y, 560, 10, '#697a79');
        this.R(x + 25, y - 4, 520, 5, '#2e4043');
        for (let i = 0; i < 3; i++) {
            let a = x + i * 195;
            this.R(a + 23, y + 20, 142, 47, '#445862');
            this.R(a + 26, y + 23, 136, 41, '#182f3a');
            for (let k = 0; k < 3; k++) {
                this.R(a + 31 + k * 42, y + 24, 2, 39, '#637b80');
                this.R(a + 32 + k * 42, y + 25, 34, 37, (i + k) % 3 === 0 ? '#52615c' : '#24414e');
                if (lights) {
                    this.R(a + 32 + k * 42, y + 25, 34, 3, '#9d9672');
                }
            }
            this.R(a + 172, y + 12, 2, 83, '#687b78');
        }
        // passengers visible through windows
        {
            for (let i = 0; i < 5; i++)
                this.pixelPerson(x + 43 + i * 105, y + 68, 12 + i, 0, .62, 1, false);
        }
        // Door jamb and cabin recess are drawn first. Shrinking the visible leaf
        // inside its own opening imitates a sliding pocket; no panels spill into windows.
        const doors = [104, 298, 492];
        for (const d of doors) {
            const dx = x + d, gap = Math.round(opened * 18), leaf = 19 - gap;
            this.R(dx - 24, y + 14, 49, 83, '#6f817e');
            this.R(dx - 22, y + 16, 45, 78, '#252e31');
            this.R(dx - 19, y + 18, 39, 71, '#223039');
            this.R(dx - 18, y + 21, 37, 4, '#d7c48d');
            this.R(dx - 18, y + 18, leaf, 72, '#aeb3a9');
            this.R(dx + 1 + gap, y + 18, leaf, 72, '#b0b5a9');
            if (leaf > 5) {
                const glass = Math.min(12, leaf - 4);
                this.R(dx - 16, y + 22, glass, 43, '#284755');
                this.R(dx + 3 + gap, y + 22, glass, 43, '#284755');
                this.R(dx - 16, y + 24, Math.min(10, glass), 3, '#9fb0a9');
                this.R(dx + 3 + gap, y + 24, Math.min(10, glass), 3, '#9fb0a9');
            }
            this.R(dx - 22, y + 92, 46, 3, '#ddd5b3');
            this.R(dx - 23, y + 6, 45, 5, '#d2d1bc');
            this.R(dx - 5, y + 7, 10, 2, opened > .98 ? '#83b58c' : '#b58c63');
        }
        this.R(x + 4, y + 25, 10, 40, '#2c4751');
        this.R(x + width - 17, y + 25, 10, 40, '#2c4751');
        this.R(x + width - 9, y + 45, 6, 16, '#efd99b');
        this.R(x + 4, y + 45, 5, 17, '#ca6e58');
        for (let i = 0; i < 6; i++) {
            let xx = x + 29 + i * 95;
            this.R(xx, y + 110, 28, 6, '#121923');
            this.R(xx + 5, y + 114, 8, 7, '#1a2228');
            this.R(xx + 20, y + 114, 8, 7, '#1a2228');
        }
    }
}
