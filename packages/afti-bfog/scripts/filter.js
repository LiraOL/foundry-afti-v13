/**
 * Filtro de visibilidad con estilo para las zonas recordadas: desaturadas y atenuadas.
 * Extiende el filtro nativo y solo cambia el color de lo explorado cuando aftiOn está activo.
 */
const DECL = "uniform vec3 unexploredColor;";
const EXPLORED = /vec4 explored = vec4\(min\(\(exploredColor \* reflec\) \+ \(baseColor\.rgb \* exploredColor\), vec3\(1\.0\)\), 0\.5\);/;

function restyle(src, options) {
  if (options?.persistentVision) return src;
  if (!src.includes(DECL) || !EXPLORED.test(src)) {
    console.warn("AFTI | B.Fog: el shader nativo cambió; se usa el estilo de Foundry.");
    return src;
  }
  return src.replace(DECL, `${DECL}\n    uniform bool aftiOn;\n    uniform float aftiSat;\n    uniform float aftiBright;`)
    .replace(EXPLORED, m => `${m}
      if ( aftiOn ) {
        float g = dot(baseColor.rgb, vec3(0.299, 0.587, 0.114));
        explored = vec4(mix(vec3(g), baseColor.rgb, aftiSat) * aftiBright, 1.0);
      }`);
}

export function createFogFilterClass(Base) {
  return class AftiVisibilityFilter extends Base {
    static get defaultUniforms() {
      return { ...super.defaultUniforms, aftiOn: false, aftiSat: 0.2, aftiBright: 0.5 };
    }

    static _createFragmentShader(options) { return restyle(super._createFragmentShader(options), options); }

    // En la 13 el mismo texto sale de otro método, que en la 14 ya no existe.
    static {
      if (!("_createFragmentShader" in Base)) this.fragmentShader = options => restyle(Base.fragmentShader.call(this, options), options);
    }
  };
}
