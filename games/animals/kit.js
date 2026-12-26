/* AnimalKit: the animals that the bear games (Bear Beat, Bear Scare, Bowling Bear and Trackaholic) offer
   besides the bear, and what the games need to know about their rigs, which are named differently from the bear's.

   The models are WildMesh 3D's free demo animals (CC BY-NC 4.0), Animal Animator's tiger and elephant, hino's
   cat, GremorySaiyan's rhino and Tarek Saad's T. rex (all CC BY 4.0), slimmed by toys-src/animals/tools/build.mjs into <id>.js beside this file, each of which adds itself to
   window.ANIMAL_MODELS. They arrive as scripts, not fetched, so that the games work when opened from disk. Their
   gaits (GAITS) stay on the spot. The demos have only an idle and a walk; the tiger also trots and gallops, and the
   elephant and cat run. Each may have a CHEER (a roar, a trunk raised). The games fake
   the bear's other moves. The bear itself stays in each game.

   This is a classic script for the same reason; the games pass in their own THREE (or just its Matrix4, Vector3
   and AnimationMixer) where it is needed. */
(() => {
	const AA = 'Animal Animator', AA_URL = 'https://sketchfab.com/animalanimator',
		byAA = (id, name, title, slug) => ({ id, name, title, author: AA, authorUrl: AA_URL, credit: `“${title}” by ${AA}`, licence: 'CC BY 4.0', url: 'https://sketchfab.com/3d-models/' + slug });
	const BEAR_URL = 'https://sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1',
		WM = 'WildMesh 3D', WM_URL = 'https://sketchfab.com/WildMesh_3D',
		demo = (id, name, title, hash) => ({ id, name, title: `${title} - Realistic 3D Model (DEMO FREE)`, author: WM, authorUrl: WM_URL,
			credit: `“${title} - Realistic 3D Model (DEMO FREE)” by WildMesh 3D`, licence: 'CC BY-NC 4.0',
			url: `https://sketchfab.com/3d-models/${title.toLowerCase().replace(/ /g, '-')}-realistic-3d-model-demo-free-${hash}` });
	const K = window.AnimalKit = {
		ANIMALS: [
			{ id: 'bear', name: 'Bear', title: 'Realistic Animated Bear 3D Model', author: WM, authorUrl: WM_URL, credit: '“Realistic Animated Bear 3D Model” by WildMesh 3D', licence: 'CC BY 4.0', url: BEAR_URL },
			demo('alligator', 'Alligator', 'ALLIGATOR', '80af5463728149baba78b12f70f6ff5c'),
			demo('honey-badger', 'Honey Badger', 'HONEY BADGER', '493479902bdd4285a6342b3bde5ab75e'),
			byAA('tiger', 'Tiger', 'Siberian Tiger - Rigged, Animated, Fur (Amur)', 'siberian-tiger-rigged-animated-fur-amur-860f119b7a9f485096136789eedee908'),
			byAA('elephant', 'Elephant', 'African Elephant Bull - Rigged & Animated', 'african-elephant-bull-rigged-animated-436483857ce84c77bd0f6c76fb3d4d2d'),
			{ id: 'cat', name: 'Cat', title: 'cat animation', author: 'hino', authorUrl: 'https://sketchfab.com/Slava251114', credit: '“cat animation” by hino', licence: 'CC BY 4.0', url: 'https://sketchfab.com/3d-models/cat-animation-9c5c0721cc3b4c068706085a2b3e0dc8' },
			{ id: 'rhino', name: 'Rhino', title: 'Rhino Animation Walk', author: 'GremorySaiyan', authorUrl: 'https://sketchfab.com/GremorySaiyan', credit: '“Rhino Animation Walk” by GremorySaiyan', licence: 'CC BY 4.0', url: 'https://sketchfab.com/3d-models/rhino-animation-walk-a915d9179fe6422b9d669a3a0d726b8e' },
			{ id: 't-rex', name: 'T. rex', title: 'Rigged T-Rex Fabulous', author: 'Tarek Saad', authorUrl: 'https://sketchfab.com/Tarek.Saad.Khalifa', credit: '“Rigged T-Rex Fabulous” by Tarek Saad', licence: 'CC BY 4.0', url: 'https://sketchfab.com/3d-models/rigged-t-rex-fabulous-4083ead8f9aa49b5b10407717bf6f60a' }
		],
		// the clips the games play as gaits, slowest first, and the one-shot an animal may cheer with
		GAITS: ['Walk', 'Trot', 'Run', 'Gallop'],
		CHEER: /^(Howl|Roar|Attack|Jump)$/,
		licenceUrl: a => a.licence === 'CC BY 4.0' ? 'https://creativecommons.org/licenses/by/4.0/' : 'https://creativecommons.org/licenses/by-nc/4.0/',
		info: id => K.ANIMALS.find(a => a.id === id) || K.ANIMALS[0],

		// The animal chosen last, in whichever game; the same choice carries between them
		get chosen() { try { let id = localStorage.getItem('jermolene-animal'); if (id === 'lioness') id = 'tiger'; // the lioness gave way to the tiger (the rabbit and wolf went too, back to the bear)
			return K.ANIMALS.some(a => a.id === id) ? id : 'bear'; } catch (e) { return 'bear'; } },
		set chosen(id) { try { localStorage.setItem('jermolene-animal', id); } catch (e) {} },

		// Resolve with the animal's GLB as an ArrayBuffer, loading <base><id>.js the first time. `base` is the
		// folder holding this file, relative to the page (such as '../animals/')
		load(id, base) {
			const ready = () => window.ANIMAL_MODELS && window.ANIMAL_MODELS[id];
			const p = ready() ? Promise.resolve() : new Promise((resolve, reject) => {
				const s = document.createElement('script');
				s.src = base + id + '.js'; s.onload = resolve; s.onerror = () => reject(new Error('Could not load the ' + id));
				document.head.appendChild(s);
			});
			return p.then(() => { const glb = window.ANIMAL_MODELS[id].glb; return Uint8Array.from(atob(glb), c => c.charCodeAt(0)).buffer; });
		},

		// The bones the games use, found by name in the bear's rig ('RigHead_021'), WildMesh's demos' ('Head_08') or
		// Animal Animator's ('DEF-head_86', 'DEF-neck.01_89', 'DEF-spine_01_81', 'DEF-foot.L_22', 'DEF-pad_fore.L_60',
		// whose dots three.js takes out as it loads them: 'DEF-neck01_89', 'DEF-footL_22') or the cat's ('cu_cat_hips_03',
		// 'cu_cat_neck0_00', 'cu_cat_L_foot_07', 'cu_cat_R_hand_047').
		// The rhino's are 3ds Max biped bones ('Bip01_Head_010', 'Bip01_L_Foot_037'), the T. rex's 'jt_Head_C_08',
		// 'jt_Hips_C_031', 'jt_Foot_L_053' (its little arms aren't counted as feet).
		// `back` is the pelvis, or the alligator's first spine bone, which with the head gives the facing
		rig(model) {
			const CAT = { head: 'Head', hips: 'Pelvis', spine1: 'Spine1', spine2: 'Spine2', neck0: 'Neck1', neck1: 'Neck2',
				L_foot: 'FootL', R_foot: 'FootR', L_hand: 'HandL', R_hand: 'HandR' };
			const B = {}, name = n => { n = n.replace(/_\d+$/, '').replace(/^Rig/, '');
				if (n.startsWith('cu_cat_')) { n = n.slice(7); return CAT[n] || n; }
				if (n.startsWith('Bip01_') || n.startsWith('jt_')) { n = n.replace(/^Bip01_|^jt_/, '').replace(/_C$/, '');
					return { Hips: 'Pelvis', Neck: 'Neck1', L_Foot: 'FootL', R_Foot: 'FootR', L_Hand: 'HandL', R_Hand: 'HandR', Foot_L: 'FootL', Foot_R: 'FootR' }[n] || n; }
				if (n.startsWith('DEF-')) { n = n.slice(4).replace(/[._]?0*(\d+)$/, '$1'); n = n[0].toUpperCase() + n.slice(1); }
				return n; };
			model.traverse(o => { if (o.isBone) { const n = name(o.name); if (!B[n]) B[n] = o; } });
			const feet = Object.keys(B).filter(n => /Ankle$|^(Left|Right)(Hand|Foot)$|^(Foot|Hand|Pad_fore|Pad_hind)\.?[LR]$/.test(n)).map(n => B[n]);
			return { bones: B, isBear: !!B.LBLeg1, root: B.Root || null, back: B.Pelvis || B.Spine1, head: B.Head,
				necks: ['Neck1', 'Neck2', 'Neck3'].map(n => B[n]).filter(Boolean), chest: B.Chest || B.Spine2 || B.Spine1, feet };
		},

		// How fast, in the model's own units per second, a walk that stays on the spot would carry the animal:
		// each foot sweeps back while it is down, by about as far as the body goes in a stride, and a clip may hold
		// more than one stride (the elephant's walk has two), counted from how often the foot turns back
		walkSpeed(THREE, model, clip) {
			const { feet, back, head } = K.rig(model);
			if (!feet.length || !clip) return 0;
			const bones = []; model.traverse(o => { if (o.isBone) bones.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
			model.updateMatrixWorld(true);
			const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), v = new THREE.Vector3(),
				fwd = head.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).sub(back.getWorldPosition(v).applyMatrix4(inv)).setY(0).normalize(),
				mixer = new THREE.AnimationMixer(model), act = mixer.clipAction(clip).play(),
				lo = feet.map(() => Infinity), hi = feet.map(() => -Infinity), track = feet.map(() => []), N = 96;
			for (let i = 0; i < N; i++) {
				mixer.setTime(clip.duration * i / N); model.updateMatrixWorld(true);
				feet.forEach((f, j) => { const d = f.getWorldPosition(v).applyMatrix4(inv).dot(fwd); lo[j] = Math.min(lo[j], d); hi[j] = Math.max(hi[j], d); track[j].push(d); });
			}
			// strides: the turns from going back to going forward, ignoring wobbles under a fifth of the sweep
			const strides = track.map((t, j) => { const tol = (hi[j] - lo[j]) * 0.2; let n = 0, dir = 0, ext = t[0];
				for (const x of t.concat(t)) { if (dir >= 0 && x < ext - tol) { if (dir > 0) n++; dir = -1; ext = x; } else if (dir <= 0 && x > ext + tol) { if (dir < 0) n++; dir = 1; ext = x; } else ext = dir > 0 ? Math.max(ext, x) : Math.min(ext, x); }
				return Math.max(1, Math.round(n / 4)); }).sort((a, b) => a - b)[track.length >> 1];
			act.stop(); mixer.uncacheRoot(model);
			for (const [o, p, q, s] of bones) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
			model.updateMatrixWorld(true);
			return feet.reduce((sum, f, j) => sum + hi[j] - lo[j], 0) / feet.length * strides / clip.duration;
		},
		// [[name, speed], ...] for each of the gaits among `clips`, slowest first (a gallop, with its moments in the
		// air, goes further than its feet sweep, so it is put at least a third faster than the gait before it)
		gaitSpeeds(THREE, model, clips) {
			const out = [];
			for (const n of K.GAITS) { const c = clips.find(c => c.name === n); if (!c) continue;
				let v = K.walkSpeed(THREE, model, c); if (out.length) v = Math.max(v, out[out.length - 1][1] * 1.35); out.push([n, v]); }
			return out;
		}
	};
})();
