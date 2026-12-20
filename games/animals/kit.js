/* AnimalKit: the animals that the bear games (Bear Beat, Bear Scare, Bowling Bear and Trackaholic) offer
   besides the bear, and what the games need to know about their rigs, which are named differently from the bear's.

   The models are WildMesh 3D's free demo animals (CC BY-NC 4.0), slimmed by toys-src/animals/tools/build.mjs
   into <id>.js beside this file, each of which adds itself to window.ANIMAL_MODELS. They arrive as scripts, not
   fetched, so that the games work when opened from disk. They have only an idle (the wolf a howl instead) and a
   walk that stays on the spot, so the games fake the bear's other moves. The bear itself stays in each game.

   This is a classic script for the same reason; the games pass in their own THREE (or just its Matrix4, Vector3 and AnimationMixer) where it is needed. */
(() => {
	const BEAR_URL = 'https://sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1',
		demo = (id, name, title, hash) => ({ id, name, credit: `“${title} - Realistic 3D Model (DEMO FREE)” by WildMesh 3D`, licence: 'CC BY-NC 4.0',
			url: `https://sketchfab.com/3d-models/${title.toLowerCase().replace(/ /g, '-')}-realistic-3d-model-demo-free-${hash}` });
	const K = window.AnimalKit = {
		ANIMALS: [
			{ id: 'bear', name: 'Bear', credit: '“Realistic Animated Bear 3D Model” by WildMesh 3D', licence: 'CC BY 4.0', url: BEAR_URL },
			demo('alligator', 'Alligator', 'ALLIGATOR', '80af5463728149baba78b12f70f6ff5c'),
			demo('honey-badger', 'Honey Badger', 'HONEY BADGER', '493479902bdd4285a6342b3bde5ab75e'),
			demo('lioness', 'Lioness', 'LIONESS', '51e60bf5fe37445e91093b4b00a5b0aa'),
			demo('rabbit', 'Rabbit', 'RABBIT', 'd70284ea0d7644988bdcd327c3ffb59a'),
			demo('wolf', 'Wolf', 'WOLF', '8840b859a566485c874a27b1731e1db8')
		],
		info: id => K.ANIMALS.find(a => a.id === id) || K.ANIMALS[0],

		// The animal chosen last, in whichever game; the same choice carries between them
		get chosen() { try { const id = localStorage.getItem('jermolene-animal'); return K.ANIMALS.some(a => a.id === id) ? id : 'bear'; } catch (e) { return 'bear'; } },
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

		// The bones the games use, found by name in the bear's rig ('RigHead_021') or the others' ('Head_08').
		// `back` is the pelvis, or the alligator's first spine bone, which with the head gives the facing
		rig(model) {
			const B = {};
			model.traverse(o => { if (o.isBone) { const n = o.name.replace(/_\d+$/, '').replace(/^Rig/, ''); if (!B[n]) B[n] = o; } });
			const feet = Object.keys(B).filter(n => /Ankle$|^(Left|Right)(Hand|Foot)$/.test(n)).map(n => B[n]);
			return { bones: B, isBear: !!B.LBLeg1, root: B.Root || null, back: B.Pelvis || B.Spine1, head: B.Head,
				necks: ['Neck1', 'Neck2', 'Neck3'].map(n => B[n]).filter(Boolean), chest: B.Chest || B.Spine2 || B.Spine1, feet };
		},

		// How fast, in the model's own units per second, a walk that stays on the spot would carry the animal:
		// each foot sweeps back while it is down, by about as far as the body goes in one cycle
		walkSpeed(THREE, model, clip) {
			const { feet, back, head } = K.rig(model);
			if (!feet.length || !clip) return 0;
			const bones = []; model.traverse(o => { if (o.isBone) bones.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
			model.updateMatrixWorld(true);
			const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), v = new THREE.Vector3(),
				fwd = head.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).sub(back.getWorldPosition(v).applyMatrix4(inv)).setY(0).normalize(),
				mixer = new THREE.AnimationMixer(model), act = mixer.clipAction(clip).play(),
				lo = feet.map(() => Infinity), hi = feet.map(() => -Infinity), N = 40;
			for (let i = 0; i < N; i++) {
				mixer.setTime(clip.duration * i / N); model.updateMatrixWorld(true);
				feet.forEach((f, j) => { const d = f.getWorldPosition(v).applyMatrix4(inv).dot(fwd); lo[j] = Math.min(lo[j], d); hi[j] = Math.max(hi[j], d); });
			}
			act.stop(); mixer.uncacheRoot(model);
			for (const [o, p, q, s] of bones) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
			model.updateMatrixWorld(true);
			return feet.reduce((sum, f, j) => sum + hi[j] - lo[j], 0) / feet.length / clip.duration;
		}
	};
})();
