const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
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
    }
    R(x, y, w, h, color) {
        const [rgb, alpha] = parseColor(color);
        this.paint.fillStyle(rgb, alpha).fillRect(Math.round(x), Math.round(y), Math.max(0, Math.ceil(w)), Math.max(0, Math.ceil(h)));
    }
    T(content, x, y, color = '#c6bc9f', size = 10) {
        // Called during static station construction; these texts stay below the arriving train.
        this.add.text(x, y - size, content, { fontFamily: 'monospace', fontSize: `${size}px`, fontStyle: 'bold', color }).setDepth(1);
    }
    pixelPerson(x, foot, seed, mode = 0, scale = 1) {
        const R = (rx, ry, w, h, color) => this.R(x + rx * scale, foot + ry * scale, w * scale, h * scale, color);
        const step = Math.sin(this.timeSeconds * 4 + seed) * 2;
        const coats = ['#c68e71', '#829aa6', '#a3a17d', '#8c7b99', '#9b6f66', '#85a59d', '#ddad78', '#637681'];
        const coat = coats[seed % coats.length], skin = ['#daa98e', '#c89278', '#edbca0', '#8b655a'][seed % 4], hair = ['#2c2934', '#4b3933', '#6b5648', '#94917b'][seed % 4];
        R(-4, -29, 8, 8, hair);
        R(-4, -24, 8, 8, skin);
        R(-6, -17, 12, 12, coat);
        R(-6, -15, 3, 11, coat);
        R(4, -15, 3, 11, coat);
        R(-5, -5, 4, 6 + (mode ? step : 0), '#303c48');
        R(1, -5, 4, 6 - (mode ? step : 0), '#303c48');
        R(-2, -20, 2, 2, '#392f2a');
        if (seed % 7 === 0)
            R(5, -10, 4, 8, '#80684c');
    }
    update(_time, delta) {
        this.timeSeconds += Math.min(delta / 1000, .05);
        const time = this.timeSeconds;
        const phase = time % 34;
        let trainX = -615, opened = 0, status = 'ПОЕЗД В ТОННЕЛЕ';
        if (phase < 7) {
            trainX = -615 + ease(phase / 7) * 634;
            status = 'ПРИБЫТИЕ СОСТАВА';
        }
        else if (phase < 26) {
            trainX = 19;
            status = phase < 10 ? 'ОТКРЫТИЕ ДВЕРЕЙ' : phase < 22 ? 'ПОСАДКА И ВЫСАДКА' : 'ЗАКРЫТИЕ ДВЕРЕЙ';
            opened = ease((phase - 7) / 2) * Math.min(1, (26 - phase) / 3);
        }
        else {
            trainX = 19 + ease((phase - 26) / 8) * 690;
            status = 'ОТПРАВЛЕНИЕ СОСТАВА';
        }
        if (status !== this.status) {
            this.status = status;
            const el = document.getElementById('trainStatus');
            if (el)
                el.textContent = status;
        }
        this.paint = this.lamps;
        this.paint.clear();
        for (let x = 55; x < 640; x += 170)
            this.R(x - 17, 50, 34, 2, Math.sin(time * 1.6 + x) < -.9 ? '#5c6561' : '#e6d5a3');
        this.paint = this.backgroundPeople;
        this.paint.clear();
        for (let i = 0; i < 8; i++) {
            const xx = 76 + i * 73 + Math.sin(time * .2 + i) * 4;
            this.pixelPerson(xx, 246, i + 15, i % 3 === 0 ? 1 : 0, .76);
        }
        this.paint = this.train;
        this.paint.clear();
        this.trainRender(trainX, opened, phase >= 7 && phase <= 26);
        this.paint = this.foreground;
        this.paint.clear();
        for (let i = 0; i < 12; i++) {
            const xx = ((i * 57 + 26 + (time * (i % 2 ? 1.9 : -1.8))) % 680 + 680) % 680 - 20;
            const sy = 264 + (i % 3) * 3;
            this.pixelPerson(xx, sy, i + 2, 1, 1);
        }
        if (opened > .5) {
            for (let i = 0; i < 5; i++) {
                const d = [123, 317, 511][i % 3], p = ease((phase - 10 - i * .48) / 3.2);
                if (phase > 9 && phase < 18)
                    this.pixelPerson(d + (i % 2 ? -1 : 1) * p * (22 + i * 13), 260 + (i % 2) * 3, 20 + i, 1, 1 - p * .1);
            }
            for (let i = 0; i < 5; i++) {
                const d = [123, 317, 511][i % 3], p = ease((phase - 16 - i * .35) / 4.1);
                if (phase > 15 && phase < 24) {
                    const start = d + (i % 2 ? -1 : 1) * (28 + i * 13);
                    this.pixelPerson(start + (d - start) * p, 263 + (i % 3) * 2, 33 + i, 1, 1 - p * .15);
                }
            }
        }
        this.paint = this.hud;
        this.paint.clear();
        this.R(12, 12, 173, 24, '#0a1a25');
        this.R(14, 14, 169, 20, '#243a41');
        const s = this.readSceneState();
        this.hudText.setText(`ДЕНЬ ${String(Math.min(7, s.day)).padStart(2, '0')}   ЖИТЕЛИ ${s.pop}`);
        this.paint = this.dust;
        this.paint.clear();
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i], py = (p.y + time * p.s * 12) % 360;
            this.R(p.x, py, p.r, p.r, i % 2 ? '#afa17f66' : '#afa17f44');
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
        if (opened) {
            for (let i = 0; i < 5; i++)
                this.pixelPerson(x + 35 + i * 107, y + 69, 12 + i, 0, .65);
        }
        const doors = [104, 298, 492];
        doors.forEach((d, j) => {
            let dx = x + d;
            this.R(dx - 24, y + 14, 49, 83, '#6f817e');
            this.R(dx - 22, y + 16, 45, 78, '#252e31');
            this.R(dx - 19, y + 18, 39, 71, '#a8a99d');
            const gap = Math.round(opened * 18);
            this.R(dx - 18 - gap, y + 18, 19, 72, '#aeb3a9');
            this.R(dx + 1 + gap, y + 18, 19, 72, '#b0b5a9');
            this.R(dx - 13 - gap, y + 22, 12, 43, '#284755');
            this.R(dx + 4 + gap, y + 22, 12, 43, '#284755');
            this.R(dx - 12 - gap, y + 24, 10, 3, '#9fb0a9');
            this.R(dx + 5 + gap, y + 24, 10, 3, '#9fb0a9');
            this.R(dx - 22, y + 92, 46, 3, '#ddd5b3');
            if (opened > 0.65) {
                this.R(dx - 17, y + 20, 34, 67, '#223039');
                this.R(dx - 14, y + 25, 29, 4, '#d7c48d');
            }
            this.R(dx - 23, y + 6, 45, 5, '#d2d1bc');
        });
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
