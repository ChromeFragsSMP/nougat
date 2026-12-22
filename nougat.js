// ---- Höhenanzeige: Scrollen heißt tiefer gehen ----
(() => {
	const anzeige = document.getElementById('hoehe');
	const orte = [...document.querySelectorAll('[data-y]')];
	let geplant = false;

	function messen() {
		geplant = false;
		const mitte = innerHeight / 2;
		let y = Number(orte[0].dataset.y);
		for (let i = 0; i < orte.length; i++) {
			const kasten = orte[i].getBoundingClientRect();
			if (kasten.top > mitte) break;
			const hier = Number(orte[i].dataset.y);
			const naechster = i + 1 < orte.length ? Number(orte[i + 1].dataset.y) : hier;
			y = hier + (naechster - hier) * Math.min(1, (mitte - kasten.top) / kasten.height);
		}
		anzeige.textContent = 'Y ' + Math.round(y).toString().replace('-', '−');
	}

	function planen() {
		if (!geplant) {
			geplant = true;
			requestAnimationFrame(messen);
		}
	}
	addEventListener('scroll', planen, { passive: true });
	addEventListener('resize', planen);
	messen();
})();

// ---- Tag und Abend am Dönerladen ----
(() => {
	const bild = document.querySelector('.tageszeit');
	const regler = bild.querySelector('input');
	const stellen = () => bild.style.setProperty('--tag', regler.value + '%');
	regler.addEventListener('input', stellen);
	stellen();
})();

// ---- Figuren ansprechen: echte Sprüche aus dem Spiel ----
(() => {
	const sprueche = {
		engel: [
			['Engel', 'Friede sei mit dir, Wanderer.'],
			['Engel', 'Wir wachen über diese Insel. Tu niemandem etwas, dann geschieht dir nichts.'],
			['Engel', 'Lass dich von unseren Flügeln nicht täuschen.'],
			['Engel', 'Im Dönerladen sitzt ein Mann, der uns Liebesbriefe schreibt. Wir antworten nicht.'],
			['Engel', 'Das Glitzerkraut in unserem Garten ist heilig. Daraus Staub zu brauen, ist verboten.'],
			['Engel', 'Der Nougat in euren Bergen? Uns ist vor langer Zeit ein Kessel umgekippt. Das bleibt bitte unter uns.'],
		],
		haendler: [
			['Dimitri', 'Der Chef ist beschäftigt. Kein Stress, dann gibt’s keinen Stress.'],
			['Händler', 'Einmal hab ich einem Engel Döner mitgebracht. Sie hat gelächelt. Dann kam das Lichtschwert.'],
			['Händler', 'Ich würde ja selbst zu den Himmelsinseln hoch. Aber Dimitri hat Höhenangst.'],
			['Dimitri', 'Höhenangst? Wer sagt das? … Der Chef redet zu viel.'],
			['Händler', 'Den Messerkolben hab ich beim Kartenspielen gewonnen. Vom Dönermeister. Er redet bis heute nicht darüber.'],
			['Dimitri', 'Kaufen ja, Ärger nein.'],
			['Händler', 'Du hast mich nie gesehen, verstanden?'],
			['Händler', 'Psst … komm rein. Bei mir zahlt man mit Spielchips.'],
		],
		burger: [
			['Kassenkraft', 'Pommes dazu? Pommes gehen immer.'],
			['Burgerkoch', 'Drei Minuten zwanzig. Keine Sekunde länger. Pommes sind Präzision.'],
			['Kassenkraft', 'Creeper bitte am Drive-in bestellen. Hausordnung.'],
			['Burgerkoch', 'Nachts kommen Leute in Anzügen durch meine Küche. Die bestellen nie was.'],
			['Kassenkraft', 'Hinten im Lager? Da sind nur Kartoffeln. Und Musik. Aber hauptsächlich Kartoffeln.'],
			['Türsteher', 'Du siehst nichts. Ich sehe nichts. Die Tür da siehst du auch nicht.'],
			['Türsteher', 'Dimitri vom Dönerladen? Mein Cousin. Der ist der Nette.'],
			['Kassenkraft', 'Der Dönermeister im Dorf sagt, wir wären keine Konkurrenz. Er sagt es sehr oft.'],
			['Kassenkraft', 'Ein Lächeln kostet nichts. Der Burger schon.'],
		],
		mann: [
			['Obdachloser', 'Ich bin da oben aufgewachsen, weißt du? Bei den Engeln, auf einer Himmelsinsel.'],
			['Obdachloser', 'Nur fliegen hab ich nie gelernt.'],
			['Obdachloser', 'Vor Kummer sind mir die Haare ausgefallen. Alle. An einem Tag.'],
			['Obdachloser', 'Hunger hab ich auch. Für einen Döner geb ich dir Samen vom Glitzerkraut.'],
			['Obdachloser', 'Jedes Jahr liegt eine weiße Feder vor meiner Brücke. Ich tu so, als wüsste ich nicht, von wem.'],
			['Obdachloser', 'Haste Glitzerstaub? Ich hab was Himmlisches dafür.'],
		],
	};
	for (const figur of document.querySelectorAll('.figur')) {
		const zeilen = sprueche[figur.dataset.wer];
		let naechste = 0;
		const reden = () => {
			const [wer, was] = zeilen[naechste++ % zeilen.length];
			figur.querySelector('.spruch b').textContent = wer + ':';
			figur.querySelector('.spruch span').textContent = was;
		};
		figur.querySelector('button').addEventListener('click', reden);
		figur.querySelector('img').addEventListener('click', reden);
	}
})();

// ---- Der Boden zwischen Brücke und Mine: abbaubar ----
(() => {
	const PIXEL = 16;
	const REIHEN = 7;
	const DAUER = 180;
	const leinwand = document.getElementById('erde');
	const wand = leinwand.parentElement;
	const text = document.getElementById('fund');
	const zu = document.getElementById('zu');
	const stift = leinwand.getContext('2d');
	const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const weg = new Set();
	const splitter = [];
	let spalten = 0;
	let gross = 56;
	let nougat = 0;
	let hacke = false;
	let arbeit = null; // { x, y, seit }
	let zeiger = null;
	let laeuft = false;

	// Immer dieselbe Welt, egal wie oft man neu lädt
	const zufall = (x, y, n) => {
		const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
		return v - Math.floor(v);
	};

	function kachel(farben, extra) {
		const c = document.createElement('canvas');
		c.width = c.height = PIXEL;
		const s = c.getContext('2d');
		for (let y = 0; y < PIXEL; y++) {
			for (let x = 0; x < PIXEL; x++) {
				s.fillStyle = farben[Math.floor(zufall(x, y, farben.length) * farben.length)];
				s.fillRect(x, y, 1, 1);
			}
		}
		if (extra) extra(s);
		return c;
	}

	const erdfarben = ['#7a5236', '#6d482f', '#865c3e', '#7a5236', '#5f3e28'];
	const erde = kachel(erdfarben);
	const gras = kachel(erdfarben, (s) => {
		const gruen = ['#6f9a48', '#7fae53', '#628a3f'];
		for (let x = 0; x < PIXEL; x++) {
			const tief = 3 + Math.floor(zufall(x, 3, 9) * 3);
			for (let y = 0; y < tief; y++) {
				s.fillStyle = gruen[Math.floor(zufall(x, y, 5) * 3)];
				s.fillRect(x, y, 1, 1);
			}
		}
	});
	const stein = kachel(['#7d7d7d', '#747474', '#868686', '#7d7d7d', '#6b6b6b', '#7d7d7d']);
	const erz = new Image();
	erz.onload = malen;
	erz.src = 'bilder/block_nougat_erz.png';

	const istErz = (x, y) => y >= 2 && zufall(x, y, 1) < 0.2;
	const bild = (x, y) => y === 0 ? gras : y === 1 || y === 2 && zufall(x, y, 2) < 0.4 && !istErz(x, y) ? erde : istErz(x, y) ? erz : stein;
	const da = (x, y) => x >= 0 && x < spalten && y >= 0 && y < REIHEN && !weg.has(x + ',' + y);

	function messen() {
		gross = innerWidth < 640 ? 44 : 56;
		spalten = Math.ceil(wand.clientWidth / gross);
		leinwand.width = spalten * PIXEL;
		leinwand.height = REIHEN * PIXEL;
		leinwand.style.width = spalten * gross + 'px';
		leinwand.style.height = REIHEN * gross + 'px';
		wand.style.height = REIHEN * gross + 'px';
		malen();
	}

	/** Welche Blöcke fallen, wenn man hier trifft. */
	function getroffen(x, y) {
		const out = [];
		const r = hacke ? 1 : 0;
		for (let dx = -r; dx <= r; dx++) {
			for (let dy = -r; dy <= r; dy++) {
				if (da(x + dx, y + dy)) out.push([x + dx, y + dy]);
			}
		}
		return out;
	}

	function malen() {
		stift.clearRect(0, 0, leinwand.width, leinwand.height);
		for (let x = 0; x < spalten; x++) {
			for (let y = 0; y < REIHEN; y++) {
				if (!da(x, y)) continue;
				const b = bild(x, y);
				if (b !== erz || erz.complete) stift.drawImage(b, 0, 0, PIXEL, PIXEL, x * PIXEL, y * PIXEL, PIXEL, PIXEL);
				// Kante dort, wo daneben schon ein Loch ist
				stift.fillStyle = 'rgba(0,0,0,.38)';
				if (y + 1 < REIHEN && !da(x, y + 1)) stift.fillRect(x * PIXEL, y * PIXEL + 15, PIXEL, 1);
				if (x + 1 < spalten && !da(x + 1, y)) stift.fillRect(x * PIXEL + 15, y * PIXEL, 1, PIXEL);
			}
		}
		if (arbeit) {
			const stufe = Math.min(1, (performance.now() - arbeit.seit) / DAUER);
			stift.fillStyle = 'rgba(20,12,8,.75)';
			for (const [x, y] of getroffen(arbeit.x, arbeit.y)) {
				for (let i = 0; i < stufe * 34; i++) { // Risse wachsen von der Mitte nach außen
					const winkel = Math.floor(zufall(i % 5, 1, 3) * 8) / 8 * Math.PI * 2 + i % 5;
					const weit = Math.floor(i / 5) + 0.5;
					stift.fillRect(x * PIXEL + 8 + Math.round(Math.cos(winkel + weit * 0.12) * weit), y * PIXEL + 8 + Math.round(Math.sin(winkel + weit * 0.12) * weit), 1, 1);
				}
			}
		} else if (zeiger && da(zeiger.x, zeiger.y)) {
			stift.strokeStyle = 'rgba(0,0,0,.6)';
			for (const [x, y] of getroffen(zeiger.x, zeiger.y)) stift.strokeRect(x * PIXEL + 0.5, y * PIXEL + 0.5, PIXEL - 1, PIXEL - 1);
		}
		for (const s of splitter) {
			stift.fillStyle = s.farbe;
			stift.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
		}
	}

	function brechen(x, y) {
		for (const [bx, by] of getroffen(x, y)) {
			weg.add(bx + ',' + by);
			const e = istErz(bx, by);
			if (e) nougat++;
			if (!ruhig) {
				const farben = e ? ['#e0b878', '#f0d3a0', '#7d7d7d'] : by < 2 ? ['#7a5236', '#865c3e'] : ['#7d7d7d', '#6b6b6b'];
				for (let i = 0; i < 7; i++) {
					splitter.push({ x: bx * PIXEL + Math.random() * 14, y: by * PIXEL + Math.random() * 14, vx: (Math.random() - 0.5) * 1.4, vy: -Math.random() * 1.6, farbe: farben[i % farben.length], bis: performance.now() + 420 });
				}
			}
		}
		zu.hidden = false;
		if (!hacke && nougat >= 5) {
			hacke = true;
			leinwand.classList.add('hacke');
			text.textContent = 'Du hast jetzt die Nougatspitzhacke. Neun auf einen Streich!';
		} else if (hacke) {
			const uebrig = spalten * REIHEN - weg.size;
			text.textContent = uebrig <= 0 ? 'Alles weg. Der Baron würde dich sofort einstellen.' : 'Rohnougat: ' + nougat;
		} else {
			text.textContent = nougat === 0 ? 'Noch kein Nougat. Die hellen Brocken im Stein sind es.' : 'Rohnougat: ' + nougat + ' von 5. Danach gibt es besseres Werkzeug.';
		}
	}

	function schritt() {
		const jetzt = performance.now();
		if (arbeit && jetzt - arbeit.seit >= DAUER) {
			brechen(arbeit.x, arbeit.y);
			arbeit = null;
			if (zeiger && zeiger.haelt && da(zeiger.x, zeiger.y)) arbeit = { x: zeiger.x, y: zeiger.y, seit: jetzt };
		}
		for (let i = splitter.length - 1; i >= 0; i--) {
			const s = splitter[i];
			s.vy += 0.16;
			s.x += s.vx;
			s.y += s.vy;
			if (jetzt > s.bis) splitter.splice(i, 1);
		}
		malen();
		laeuft = Boolean(arbeit) || splitter.length > 0;
		if (laeuft) requestAnimationFrame(schritt);
	}

	function los() {
		if (!laeuft) {
			laeuft = true;
			requestAnimationFrame(schritt);
		}
	}

	function stelle(e) {
		const k = leinwand.getBoundingClientRect();
		return { x: Math.floor((e.clientX - k.left) / gross), y: Math.floor((e.clientY - k.top) / gross) };
	}

	function anfangen(p) {
		if (da(p.x, p.y) && !(arbeit && arbeit.x === p.x && arbeit.y === p.y)) {
			// Schnelles Klicken: der vorige Block fällt sofort, statt stehen zu bleiben
			if (arbeit && !p.zieht) brechen(arbeit.x, arbeit.y);
			if (!da(p.x, p.y)) return;
			arbeit = { x: p.x, y: p.y, seit: performance.now() };
			los();
		}
	}

	// Maus: gedrückt halten und weitergraben. Finger: antippen, damit Wischen weiter scrollt.
	leinwand.addEventListener('pointerdown', (e) => {
		if (e.pointerType === 'mouse' && e.button === 0) {
			e.preventDefault();
			leinwand.setPointerCapture(e.pointerId);
			zeiger = { ...stelle(e), haelt: true };
			anfangen(zeiger);
		}
	});
	leinwand.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		zeiger = { ...stelle(e), haelt: Boolean(zeiger && zeiger.haelt) };
		if (zeiger.haelt) anfangen({ ...zeiger, zieht: true });
		else if (!laeuft) malen();
	});
	const loslassen = () => {
		if (zeiger) zeiger.haelt = false; // der angefangene Block fällt trotzdem
		if (!laeuft) malen();
	};
	leinwand.addEventListener('pointerup', loslassen);
	leinwand.addEventListener('pointercancel', loslassen);
	leinwand.addEventListener('pointerleave', () => {
		if (!(zeiger && zeiger.haelt)) {
			zeiger = null;
			if (!laeuft) malen();
		}
	});
	leinwand.addEventListener('click', (e) => {
		if (e.pointerType !== 'mouse') anfangen(stelle(e));
	});

	zu.addEventListener('click', () => {
		weg.clear();
		nougat = 0;
		hacke = false;
		leinwand.classList.remove('hacke');
		text.textContent = 'Als wäre nie etwas gewesen.';
		zu.hidden = true;
		malen();
	});

	addEventListener('resize', messen);
	messen();
})();
