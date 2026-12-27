# Gehirn im Glas (Startseite)

`brain_jar.py` baut das Modell prozedural in Blender (getestet mit 5.3) und exportiert ein GLB.

```sh
blender -b --python-expr 'exec(compile(open("blender/brain_jar.py").read(), "brain_jar", "exec"), {"OUT": "/tmp/brain-jar.glb"})'
npx gltfpack -i /tmp/brain-jar.glb -o assets/models/brain-jar.glb -cc -kn -kv -km -vpf -vtf
```

- Die Objektnamen (`BrainRoot`, `Banner`, `EyeL`, `EyeL_LidUp`, `JarGlass` …) werden in `assets/js/brain-jar/scene.js` verwendet.
- Wasser, Blasen, Iris, Licht und Animation entstehen in three.js (`scene.js`, `shaders.js`).
- Das Bannerbild ist aus `static/images/hackwiki.png` freigestellt: `assets/images/brain-banner.webp`.
