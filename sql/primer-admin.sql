-- Ejecutar UNA vez en la base nueva, después de schema.sql.
-- El primer acceso exige un link de invitación. Para el primer admin:
--   1) En tu computador: node -e "const t=require('crypto').randomBytes(24).toString('hex');console.log('TOKEN',t,'HASH',require('crypto').createHash('sha256').update('inv:'+t).digest('hex'))"
--   2) Pega el HASH abajo, cambia correo y nombre, y ejecuta.
--   3) Abre https://TU-PROYECTO.pages.dev/?acceso=primer&inv=TOKEN&correo=TU_CORREO y crea tu contraseña (vence en 48 h).
INSERT INTO usuarios (email, nombre, rol, activo, creado_en, invite_hash, invite_exp)
VALUES ('TU_CORREO@pulsomotor.cl', 'Luis Francisco', 'admin', 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), 'HASH_AQUI', strftime('%Y-%m-%dT%H:%M:%SZ','now','+48 hours'));
