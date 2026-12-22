"""
exportar_clientes.py · Pasa los clientes de Blender a la web (modelos/clientes/*.glb)

Abre cada .blend animado del proyecto, aligera la malla para el navegador y exporta
solo el personaje (sin cámara, luces ni mostrador) con sus cinco animaciones y sus
tres gestos de la cara. El .blend original no se guarda ni se modifica.

Uso (en una sola línea):
  blender -b --factory-startup --python herramientas/exportar_clientes.py -- <carpeta de los .blend>
"""
import os
import sys
import bpy

ORIGEN = sys.argv[sys.argv.index("--") + 1]
SALIDA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "modelos", "clientes")
CLIENTES = ["Hombre30", "Mujer30", "Hombre65", "Mujer65"]
CARAS_MAX = 2500          # las piezas con más caras que esto se simplifican
PROPORCION = 0.42
QUITAR = ("BocaInterior",)   # no se ve en la web

os.makedirs(SALIDA, exist_ok=True)


def activar(ob, todos=()):
    bpy.ops.object.select_all(action="DESELECT")
    for o in (ob, *todos):
        o.select_set(True)
    bpy.context.view_layer.objects.active = ob


for cliente in CLIENTES:
    nombre = "Cliente_" + cliente
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ORIGEN, nombre + ".blend"))
    rig = bpy.data.objects[nombre]
    rig.location = (0, 0, 0)
    rig.data.pose_position = "REST"
    if rig.animation_data:
        rig.animation_data.action = None

    piezas = []
    for ob in [o for o in rig.children if o.type == "MESH"]:
        if any(q in ob.name for q in QUITAR):
            bpy.data.objects.remove(ob)
            continue
        ob.hide_set(False); ob.hide_viewport = False
        piezas.append(ob)

    for ob in piezas:
        claves = ob.data.shape_keys
        if claves and claves.animation_data:
            for d in list(claves.animation_data.drivers):
                claves.driver_remove(d.data_path)
        if not claves and len(ob.data.polygons) > 1500:
            # Los bordes entre dos colores (cuello, puños, cintura) no se tocan: simplificados salen a picos
            vecinos = {}
            for p in ob.data.polygons:
                for v in p.vertices:
                    vecinos.setdefault(v, set()).add(p.material_index)
            interior = ob.vertex_groups.new(name="Interior_aligerar")
            interior.add([v for v, mats in vecinos.items() if len(mats) == 1], 1.0, "REPLACE")
            m = ob.modifiers.new("Aligerar", "DECIMATE")
            m.ratio = PROPORCION
            m.vertex_group = interior.name
            m.vertex_group_factor = 1000.0
            activar(ob)
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
            bpy.ops.object.modifier_apply(modifier=m.name)
            if "Interior_aligerar" in ob.vertex_groups:
                ob.vertex_groups.remove(ob.vertex_groups["Interior_aligerar"])

    # Dos mallas: el cuerpo (sin gestos) y la cara (con Exp_*)
    for etiqueta, grupo in (("Cuerpo", [o for o in piezas if not o.data.shape_keys]),
                            ("Cara", [o for o in piezas if o.data.shape_keys])):
        if not grupo:
            continue
        activar(grupo[0], grupo[1:])
        if len(grupo) > 1:
            bpy.ops.object.join()
        grupo[0].name = grupo[0].data.name = etiqueta
        print("MALLA", cliente, etiqueta, len(grupo[0].data.polygons), [s.material.name for s in grupo[0].material_slots],
              [k.name for k in grupo[0].data.shape_keys.key_blocks] if grupo[0].data.shape_keys else "")

    rig.data.pose_position = "POSE"
    activar(rig, [o for o in rig.children if o.type == "MESH"])
    salida = os.path.join(SALIDA, cliente.lower() + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=salida, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=False, export_texcoords=False, export_tangents=False, export_materials="EXPORT",
        export_skins=True, export_def_bones=False, export_morph=True, export_morph_normal=False, export_morph_animation=False,
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_frame_step=2,
        export_optimize_animation_size=True, export_cameras=False, export_lights=False, export_extras=False)
    print("GLB", salida, os.path.getsize(salida) // 1024, "KB")
