window.scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b7d9);
scene.fog = new THREE.FogExp2(0x87b7d9, 0.0025);

window.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);
scene.add(camera); // Add camera to scene so equipped items render

window.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1; // Balanced exposure for vibrant but not blown-out colors

document.getElementById("game-container").appendChild(renderer.domElement);

/* SOUND EFFECTS SYSTEM */
window.AudioCtx = window.AudioContext || window.webkitAudioContext;
window.audioCtx = null;

function initAudio() { if(!window.audioCtx) window.audioCtx = new AudioCtx(); }

window.playSound = function(type) {
    try {
        initAudio();
        if(audioCtx.state === 'suspended') audioCtx.resume();
        var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);
        if(type === 'pickup'){
            osc.type = 'sine'; osc.frequency.setValueAtTime(800, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
            osc.start(audioCtx.currentTime); osc.stop(audioCtx.currentTime + 0.2);
        } else if(type === 'break'){
            osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.2);
            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            osc.start(audioCtx.currentTime); osc.stop(audioCtx.currentTime + 0.3);
        } else if(type === 'step'){
            osc.type = 'triangle'; 
            osc.frequency.setValueAtTime(80 + Math.random()*60, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
            osc.start(audioCtx.currentTime); osc.stop(audioCtx.currentTime + 0.1);
        }
    } catch(e){}
};

document.addEventListener('click', initAudio, {once: true});
document.addEventListener('touchstart', initAudio, {once: true});

/* LIGHTS - Tuned for vibrant colors without white burn-out */
window.ambientLight = new THREE.HemisphereLight(0xffffff, 0x446688, 0.8); 
scene.add(ambientLight);

window.sunLight = new THREE.DirectionalLight(0xffffff, 1.2); // Controlled intensity
sunLight.position.set(100, 150, 80);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -200; sunLight.shadow.camera.right = 200;
sunLight.shadow.camera.top = 200; sunLight.shadow.camera.bottom = -200;
scene.add(sunLight);

/* WORLD GENERATION */
window.terrain = createTerrain(scene);
window.water = createWater(scene);
window.cloudGroup = createClouds(scene);
window.sunMesh = createSun(scene);
window.skyNight = createStarsAndMoon(scene); // Exists in code but hidden permanently

World.generate(scene);

Player.init(camera);
Interaction.init();
UI.init();

/* START SCREEN */
document.getElementById("start-btn").addEventListener("click", function(){
    document.getElementById("start-screen").style.display = "none";
});

/* WORLD TIME - PERMANENT DAYTIME */
window.worldTime = 0.5; // Fixed at noon

var save = GameSave.loadWorld();
if(save && Array.isArray(save.inventorySlots)) Inventory.load(save.inventorySlots);

/* GAME LOOP */
var clock = new THREE.Clock();

function animate(){
    requestAnimationFrame(animate);
    var delta = Math.min(clock.getDelta(), 0.05);

    // NO TIME PROGRESSION - worldTime stays at 0.5 (Midday)

    Player.update(delta);
    Interaction.update(delta);
    updateDynamicObjects(delta);
    UI.update();

    // Water wave animation
    if(water && water.material && water.material.userData && water.material.userData.shader){
        water.material.userData.shader.uniforms.time.value += delta * 1.5;
    }

    // Crystal bob animation
    var time = performance.now() * 0.001;
    for(var i = 0; i < harvestables.length; i++){
        var h = harvestables[i];
        if(h.type === "crystal") h.y = h.baseY + 0.8 + Math.sin(time * 2 + i) * 0.3;
    }

    renderer.render(scene, camera);
}

animate();

/* RESIZE */
window.addEventListener("resize", function(){
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

console.log("OpenWorld Explorer Loaded - Permanent Day Edition");
