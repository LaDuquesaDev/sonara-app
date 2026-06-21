---
nombre: commit
descripción: Stagear archivos modificados específicos, crear un commit de Git detallado siguiendo las convenciones del proyecto y presentar el mensaje final al usuario.
---

Sigue estos pasos **en orden estricto**:

### 1. Recopilar contexto (en paralelo)
Ejecuta estos tres comandos al mismo tiempo:
- `git status` — para ver todos los archivos modificados/no trackeados
- `git diff HEAD` — para ver todos los cambios (staged y unstaged)
- `git log --oneline -10` — para entender el estilo de mensajes del proyecto
- `git branch --show-current` — para extraer el nombre de la rama (y ticket ID si aplica)

### 2. Analizar los cambios
Estudia el diff con atención: entiende *qué* cambió y *por qué* (archivos nuevos, lógica modificada, rutas, estilos, configuración, etc.).

### 3. Redactar el mensaje de commit
- Extrae el ticket ID del nombre de la rama si sigue un patrón como `feature/TICKET-123-descripcion`
- Sigue la convención del proyecto según `git log` (ej. `feat:`, `fix:`, `refactor:`, `[TICKET-ID] tipo:`)
- El mensaje debe tener:
  - **Título** (primera línea): conciso, ≤72 caracteres, en tiempo presente
  - **Cuerpo** (opcional): lista con viñetas de los cambios específicos, explicando el *por qué* no solo el *qué*
  - **Co-Authored-By**: `Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>`

### 4. Verificar archivos sensibles
Antes de stagear, revisa si algún archivo modificado podría contener secretos:
- `.env`, `.env.*`, `credentials*`, `*.key`, `*.pem`, `secrets*`
- Si detectas alguno, **advierte al usuario** y no lo incluyas en el stage.

### 5. Presentar propuesta al usuario
Muestra claramente:
- Los archivos que se van a stagear
- El mensaje de commit completo

**Espera confirmación del usuario antes de continuar.** Si sugieren cambios, ajusta el mensaje.

### 6. Stagear y commitear
- Stagea **solo los archivos relevantes por nombre** (nunca `git add -A` ni `git add .`)
- Crea el commit con HEREDOC:
```
git commit -m "$(cat <<'EOF'
titulo del commit

- cambio 1
- cambio 2

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

### 7. Verificar éxito
- Si el commit falla por un **pre-commit hook**: investiga y corrige el problema, luego crea un **NUEVO commit** (nunca uses `--amend` ni `--no-verify`)
- Ejecuta `git status` para confirmar que no quedaron cambios pendientes
- Muestra el hash del commit creado (`git log --oneline -1`)
