# Formato de pruebas de caja negra y caja blanca: Mi Stock Mobile

| Control documental | Valor |
|---|---|
| Identificador | MST-QA-001 |
| Versión del documento | 1.0 |
| Fecha de elaboración | 10 de noviembre de 2026 |
| Producto | Mi Stock Mobile: gestión de inventario |
| Versión declarada en el proyecto | 1.0.0; registrar además el commit y la compilación evaluados |
| Elaboró / revisó / aprobó | __________________ / __________________ / __________________ |
| Estado | Diseño de pruebas; pendiente de ejecución |

## 1. Objetivo y alcance

Diseñar y documentar pruebas que permitan verificar el comportamiento funcional, la lógica interna y la calidad de Mi Stock Mobile en sus flujos de consentimiento, acceso, sucursales, escaneo, consulta de existencias, entradas y salidas, alertas e historial.

El formato es una adaptación académica y operativa basada en ISO/IEC/IEEE 29119. No constituye una certificación ni una declaración de conformidad completa: esa afirmación requiere contrastar los requisitos de los textos normativos completos y demostrar su cumplimiento.

Se consideran pruebas unitarias y de componentes para caja blanca, y pruebas de integración, sistema y aceptación para caja negra. Las técnicas pueden combinarse en distintos niveles. Las pruebas no funcionales complementan ambos enfoques.

### 1.1 Base real del proyecto

La revisión estática de los archivos disponibles identifica:

- React Native 0.81.5, React 19.1.0 y Expo ~54.0.0 en `package.json`. El README menciona versiones anteriores, por lo que se toma el manifiesto como referencia para este diseño.
- Configuraciones de Android e iOS en `app.json`. Su existencia no demuestra que las compilaciones hayan sido validadas.
- Un comando `npm run web`. La ejecución web es un objetivo por verificar; no se encontró en este alcance el código de un portal web independiente. Se debe comprobar la disponibilidad de dependencias web antes de ejecutar esa variante.
- Servicios de inventario para productos, movimientos, alertas e historial.
- Inicio de sesión simulado: `LoginScreen.js` solo valida campos no vacíos y llama a `login(email)` después de un temporizador. `AuthContext.js` crea un usuario local con rol de operario.
- Validación de licencia simulada: `LicenseCheckScreen.js` redirige a sucursales sin consultar el servicio de licencia.
- Sucursales de demostración en `BranchSelectionScreen.js`: Centro, Norte y Sur.
- `authService.js` contiene métodos de autenticación y licencia, pero los flujos anteriores no los consumen.
- `apiClient.js` transforma errores HTTP; su tratamiento de 401 no elimina por sí mismo el usuario de `AuthContext`.
- No se identificó un comando de pruebas automatizadas en `package.json`. No se midieron coberturas ni se ejecutaron casos como parte de la elaboración de este formato.

Los casos de autenticación real, licencia y autorización se conservan como requisitos propuestos para integración. Deben ejecutarse cuando exista un entorno autorizado y conectado. En modo demo no acreditan seguridad de producción.

La integración Wear OS queda fuera del alcance de este documento; requiere una campaña específica para reloj, sincronización y comunicación móvil–reloj.

### 1.2 Plataformas y ambientes

| Código | Plataforma | Registrar antes de ejecutar |
|---|---|---|
| AND | Android | Modelo, versión del SO, compilación, cámara y permisos |
| IOS | iOS | Modelo, versión del SO, compilación, cámara y permisos |
| WEB | Variante web de Expo | Navegador y versión, sistema, tamaño de ventana, HTTPS y soporte de cámara |
| API | Servicio de pruebas | Versión, URL de pruebas, contrato, autenticación y datos preparados |
| UNIT | Componentes y servicios aislados | Herramienta, versión, dobles de prueba y configuración de cobertura |

Ejecutar cada caso por plataforma aplicable, con registro independiente. Un caso aprobado en Android no acredita su aprobación en iOS o web. Si no puede prepararse el ambiente, registrar «Bloqueado»; si una función queda fuera del alcance aprobado de una plataforma, registrar «No aplica» y justificarlo.

## 2. Relación con las normas

| Referencia | Uso en este formato |
|---|---|
| ISO/IEC/IEEE 29119-1:2022 | Terminología común para describir pruebas y resultados |
| ISO/IEC/IEEE 29119-2:2021 | Organización del trabajo y control de la campaña |
| ISO/IEC/IEEE 29119-3:2021 | Estructura de los documentos y registros |
| ISO/IEC/IEEE 29119-4:2021 | Selección de técnicas para diseñar casos |
| ISO/IEC/IEEE 29119-5:2024 | Propuesta de procedimientos con palabras clave |
| ISO/IEC 25010:2023, familia SQuaRE | Modelo de calidad del producto |
| ISO/IEC 25023:2016 | Referencia para medición de calidad; documentar la correspondencia con el modelo 2023 |
| ISO/IEC 25040:2024 | Referencia para organizar la evaluación de calidad |

Fuentes: [serie 29119, comité ISO](https://committee.iso.org/sites/jtc1sc7/home/projects/flagship-standards/isoiecieee-29119-series.html), [parte 1](https://webstore.iec.ch/en/publication/74072), [parte 2](https://standards.ieee.org/ieee/2416/7498/), [parte 3](https://www.iso.org/standard/79429.html), [parte 4](https://webstore.iec.ch/en/publication/71836), [parte 5](https://www.iso.org/standard/87233.html), [25010](https://www.iso.org/standard/78176.html), [25023](https://www.iso.org/standard/35747.html), [25040](https://www.iso.org/standard/83467.html).

### 2.1 Vocabulario de trabajo

Definiciones resumidas para este proyecto, sin reproducir el texto normativo:

| Término | Significado operativo |
|---|---|
| Caja negra | Diseñar pruebas a partir de requisitos y comportamiento observable |
| Caja blanca | Diseñar pruebas a partir de sentencias, decisiones y estructura del código |
| Base de prueba | Requisitos, reglas, contratos de API y código usados para el diseño |
| Caso de prueba | Precondiciones, datos, acciones y resultados esperados verificables |
| Procedimiento | Secuencia que prepara, ejecuta y restaura uno o varios casos |
| Oráculo | Fuente que permite decidir si el resultado es correcto, por ejemplo, una regla aprobada o la consulta independiente del stock |
| Defecto | Problema del producto que puede provocar un resultado incorrecto |
| Fallo | Comportamiento incorrecto observado durante una ejecución |
| Cobertura | Proporción de elementos definidos que fueron ejercitados, como requisitos, sentencias o ramas |
| Regresión | Repetición de pruebas para detectar efectos de un cambio |

## 3. Plan de prueba y procesos

| Actividad | Aplicación a Mi Stock Mobile | Salida / responsable |
|---|---|---|
| Organización | Definir responsabilidades, convenciones, evidencias y repositorio documental | Política o estrategia del proyecto / responsable de calidad |
| Planificación | Seleccionar plataformas, riesgos, alcance, datos, esfuerzo y criterios | Plan de campaña / líder de pruebas |
| Seguimiento y control | Revisar avance, fallos y bloqueos; ajustar prioridades y registrar cambios | Informe de estado / líder de pruebas |
| Diseño e implementación | Derivar casos de modelos, requisitos y estructura; preparar procedimientos y dobles | Especificaciones y matriz / analista de pruebas |
| Preparación del ambiente | Instalar compilación, preparar API y datos, comprobar permisos y restauración | Registro de disponibilidad / desarrollo y pruebas |
| Ejecución | Registrar resultado real y evidencia; crear incidencias cuando haya discrepancias | Bitácora e incidencias / ejecutor |
| Cierre | Consolidar cobertura, riesgos pendientes y decisión de aceptación | Informe de cierre / líder y responsable del producto |

### 3.1 Riesgos y prioridades

| Riesgo | Prioridad | Pruebas relacionadas |
|---|---|---|
| Acceso con credenciales inválidas o licencia no vigente | Alta | CN-02 a CN-05; CB-02, CB-06 y CB-07 |
| Existencias incorrectas o movimiento duplicado | Alta | CN-10 a CN-15; CB-03 y CB-10 |
| Mezcla de inventarios entre sucursales | Alta | CN-06 y CN-20; CB-11 |
| Escaneo bloqueado o repetido | Media | CN-07 a CN-09; CB-04 |
| Pérdida de contexto o bloqueo por fallos de red | Alta | CN-18 y CN-19; CB-06 y CB-08 |
| Información ilegible o flujo inutilizable en una plataforma | Media | CN-21; evaluación de interacción y compatibilidad |

### 3.2 Criterios de entrada, suspensión y salida

**Entrada:** identificar versión/commit; confirmar alcance y reglas; preparar ambiente, datos restaurables, cuentas y permisos; verificar disponibilidad del servicio o del simulador claramente identificado. Las pruebas unitarias aisladas pueden comenzar aunque la integración esté bloqueada.

**Suspensión:** detener los casos dependientes si el servicio está indisponible, los datos no son confiables o un fallo impide continuar. Registrar causa, casos afectados y responsable. Reanudar tras corregir y comprobar el ambiente.

**Salida propuesta:** todos los casos de prioridad alta aprobados; ningún defecto crítico o alto abierto; al menos 95 % de aprobación entre los casos aplicables planificados; cobertura de requisitos críticos del 100 %; metas de cobertura estructural satisfechas en módulos seleccionados; informe y riesgos residuales revisados. Un caso bloqueado o pendiente no cuenta como aprobado. Toda excepción requiere una decisión documentada del responsable del producto.

Estos umbrales son propuestas para Mi Stock Mobile; no son porcentajes obligatorios impuestos por ISO.

## 4. Base de prueba y datos

Los siguientes identificadores son una base propuesta para trazabilidad, no identificadores preexistentes en el repositorio. Confirmar con el responsable del producto las reglas todavía no implementadas.

| Requisito | Descripción | Base |
|---|---|---|
| RF-01 | Continuar tras aceptar ambos consentimientos | ConsentScreen / AuthContext |
| RF-02 | Validar campos y autenticar credenciales reales | LoginScreen; integración real pendiente |
| RF-03 | Verificar licencia antes de operar | LicenseCheckScreen; verificación real pendiente |
| RF-04 | Seleccionar sucursal y aislar sus datos | BranchSelectionScreen / servicios |
| RF-05 | Consultar producto por código y manejar permisos | ScanProductScreen / inventoryService |
| RF-06 | Mostrar existencias y niveles de stock | ProductDetailScreen |
| RF-07 | Registrar entrada con cantidad válida | RegisterMovementScreen |
| RF-08 | Registrar salida con cantidad válida y sin stock negativo | Pantalla de movimientos; regla de stock propuesta para API |
| RF-09 | Consultar alertas y marcarlas como leídas | AlertsScreen / servicios |
| RF-10 | Consultar historial por sucursal y producto | HistoryScreen / servicios |
| RF-11 | Cerrar sesión e impedir acceso posterior a operaciones protegidas | AuthContext / navegación; revocación remota por integrar |
| RNF-01 | Recuperarse de errores sin confirmar operaciones inciertas | Cliente HTTP y pantallas |
| RNF-02 | Operar en las plataformas incluidas en el alcance | Configuración y verificación por plataforma |
| RNF-03 | Restringir datos y operaciones al usuario autorizado | Requisito de seguridad para integración |

### 4.1 Datos controlados

| Dato | Valor propuesto |
|---|---|
| Usuario de pruebas | operario.qa@example.com, creado solo en ambiente de pruebas |
| Contraseña válida / inválida | Valores del entorno QA; no guardar secretos reales en evidencias |
| Sucursales | Centro, id 1; Norte, id 2; verificar correspondencia en la API de pruebas |
| Producto de pruebas | P-001, id asignado por el ambiente, nombre «Producto QA», unidad indivisible |
| Código | Code 128 con contenido MST-QA-001, registrado en la API de pruebas |
| Stock inicial de P-001 | Centro: 20; Norte: 7 |
| Stock mínimo de P-001 | 5 |
| Cantidades inválidas | Vacío, espacios, abc, -1 y 0 |
| Cantidades válidas enteras | 1, 2 y 5 |
| Límites de salida con stock 20 | 19, 20 y 21 |
| Cantidad fraccionaria | 0.5; resultado según regla de unidad aprobada |

Restaurar el stock y las alertas antes de cada caso que los modifique. Ejecutar CN-10 y CN-11 de forma independiente: ambos parten de 20. Para este producto indivisible se propone rechazar fracciones; el código actual no distingue unidades y acepta valores numéricos positivos. Definir precisión y máximos con el responsable antes de probar otros tipos de producto. También conviene probar valores no finitos mediante llamadas de componente, pues el teclado no es una validación de negocio.

## 5. Plantilla individual de caso — documentación de pruebas

Duplicar esta ficha para cada caso y para cada plataforma evaluada.

| Campo | Contenido por completar |
|---|---|
| ID / título / versión | __________________ |
| Requisito y riesgo vinculados | __________________ |
| Tipo / técnica / nivel | Caja negra o blanca; técnica concreta; unitario, integración, sistema o aceptación |
| Elemento y base de prueba | Pantalla, función, requisito, contrato y versión de código |
| Prioridad | Alta / media / baja |
| Ambiente | Demo / servicio simulado / integración real QA; indicar plataforma y versiones |
| Precondiciones | Cuenta, licencia, sucursal, stock y permisos necesarios |
| Datos de entrada | Valores exactos o referencia al conjunto de datos |
| Preparación y pasos | Acciones numeradas, incluidas las verificaciones intermedias |
| Resultado esperado | Salida y cambio de estado verificables; indicar el oráculo |
| Poscondiciones y limpieza | Estado final esperado y cómo restaurarlo |
| Resultado obtenido | Completar solo al ejecutar |
| Estado | Pendiente / aprobado / fallido / bloqueado / no aplica |
| Evidencia | Captura, video, petición/respuesta saneada, registro o informe de cobertura |
| Incidencia vinculada | ID del defecto, si corresponde |
| Ejecutor / fecha y hora / revisor | __________________ |

### 5.1 Caso desarrollado: CN-10 — registrar entrada

| Campo | Especificación |
|---|---|
| Requisito | RF-07 |
| Tipo / técnica / nivel | Caja negra / partición válida y transición de estado / integración |
| Prioridad | Alta |
| Ambiente | AND, IOS o WEB con API QA; registrar una ejecución por plataforma |
| Precondiciones | Cuenta habilitada, sucursal Centro activa, P-001 con stock 20, servicio disponible |
| Datos | Tipo entrada; cantidad 5; notas «Recepción QA»; pasillo A1; anaquel 01 |
| Paso 1 | Consultar P-001 y comprobar stock inicial 20 mediante una consulta independiente al servicio de pruebas |
| Paso 2 | Abrir «Registrar Entrada», introducir los datos y pulsar el botón de registro una vez |
| Paso 3 | Comprobar mensaje «Entrada registrada correctamente» y retorno a la pantalla anterior |
| Paso 4 | Volver a consultar el producto desde una fuente actualizada y abrir el historial |
| Resultado esperado | Stock 25 en Centro; un movimiento de entrada por 5 vinculado al producto y sucursal; notas y ubicación conservadas; Norte mantiene stock 7 |
| Oráculo | Stock inicial + cantidad de entrada y registros confirmados por la API QA |
| Limpieza | Restaurar el producto y retirar el movimiento por el mecanismo de fixtures del ambiente QA |
| Resultado obtenido / evidencia | Pendientes de ejecución |
| Estado | Pendiente |

La confirmación visual no basta para aprobar una modificación de inventario: comprobar persistencia. La pantalla anterior puede conservar datos recibidos por navegación; verificar su actualización como parte del caso.

## 6. Diseño de caja negra — técnicas basadas en especificaciones

Se usan particiones de equivalencia, valores límite, tablas de decisión y transiciones de estado. Los resultados esperados representan criterios de aceptación; no son resultados ya observados.

| ID | Requisito | Técnica | Datos y procedimiento resumido | Resultado esperado | Prioridad |
|---|---|---|---|---|---|
| CN-01 | RF-01 | Tabla de decisión | Probar privacidad/términos: no/no, sí/no, no/sí y sí/sí; intentar continuar | Continuar solo con ambos aceptados; verificar persistencia de la aceptación al reiniciar | Media |
| CN-02 | RF-02 | Particiones | Enviar correo o contraseña vacíos o con solo espacios | Marcar cada campo obligatorio faltante y no iniciar sesión | Alta |
| CN-03 | RF-02 | Particiones | Ingresar cuenta válida y contraseña incorrecta contra API QA | Rechazar acceso y no establecer sesión; modo demo no acredita este requisito | Alta |
| CN-04 | RF-02 | Transiciones | Autenticar credenciales válidas contra API QA | Crear sesión autorizada y avanzar al control de licencia; confirmar identidad del servicio | Alta |
| CN-05 | RF-03 | Tabla de decisión | Preparar licencia vigente, vencida y servicio de licencia indisponible; intentar operar | Permitir con licencia vigente; bloquear vencida; informar error sin conceder acceso no verificado | Alta |
| CN-06 | RF-04 | Transiciones | Seleccionar Centro y después iniciar otra sesión en Norte; consultar datos | Cada sesión usa su sucursal activa y muestra sus existencias, alertas e historial | Alta |
| CN-07 | RF-05 | Particiones | Con permiso de cámara, escanear MST-QA-001 | Consultar por código y sucursal; abrir el producto correspondiente | Media |
| CN-08 | RF-05 | Particiones | Escanear código inexistente; esperar y escanear uno válido | Informar que no existe y permitir nuevo escaneo sin reiniciar la app | Media |
| CN-09 | RF-05 | Transiciones | Negar permiso de cámara, volver a abrir escáner y concederlo si el SO lo permite | Mostrar solicitud/estado de permiso sin cierre inesperado; recuperar escaneo tras concederlo | Media |
| CN-10 | RF-07 | Partición válida | Registrar entrada 5 con stock inicial 20 | Persistir stock 25 y un movimiento; consultar datos actualizados | Alta |
| CN-11 | RF-08 | Partición válida | Registrar salida 5 con stock inicial 20 | Persistir stock 15 y un movimiento; consultar datos actualizados | Alta |
| CN-12 | RF-07, RF-08 | Particiones y límites | Intentar cada valor: vacío, espacios, abc, -1 y 0 | Rechazar cada uno; no enviar movimiento ni cambiar stock | Alta |
| CN-13 | RF-08 | Valores límite | Reiniciar stock 20 antes de cada salida: 19, 20 y 21 | Aceptar 19 y 20; rechazar 21 sin persistir stock negativo, según regla propuesta | Alta |
| CN-14 | RF-07, RF-08 | Particiones | Registrar 0.5 para producto indivisible y para uno fraccionable configurado | Aplicar regla de unidad y precisión aprobada; no asumir que todo decimal es inválido | Media |
| CN-15 | RF-07, RF-08 | Transiciones | Pulsar registrar dos veces rápidamente con cantidad 5 | Persistir un solo movimiento y un único cambio de stock | Alta |
| CN-16 | RF-09 | Valores límite y transiciones | Preparar alertas con stock 4, 5 y 6 y mínimo 5; consultar y marcar una como leída | Comprobar regla aprobada de generación; en alertas recibidas, 4 y 5 se muestran como bajas; retirar de pendientes solo tras confirmar lectura | Media |
| CN-17 | RF-10 | Particiones | Preparar movimientos en ambas sucursales y dos productos; abrir historial general y de P-001 | General: solo sucursal activa; por producto: además solo P-001; cantidades, tipos y datos coinciden con API | Alta |
| CN-18 | RNF-01 | Transiciones | Desconectar red antes de consultar y antes de enviar un movimiento | Mostrar error, retirar indicador de carga y no anunciar éxito sin confirmación; verificar stock e historial al recuperar conexión | Alta |
| CN-19 | RF-11 | Transiciones | Cerrar sesión e intentar volver a pantallas protegidas | Limpiar usuario y sucursal y mostrar acceso; verificar rechazo de peticiones no autorizadas en integración | Alta |
| CN-20 | RF-04, RNF-03 | Tabla de decisión | Con cuenta limitada a Centro, intentar consultar/alterar Norte mediante API QA | Servicio rechaza operación; no divulgar datos ni alterar inventario de Norte | Alta |
| CN-21 | RNF-02 | Escenarios | Repetir acceso, consulta y movimiento en cada plataforma; probar teclado, desplazamiento y regreso | Controles visibles, datos legibles y flujos utilizables; documentar limitaciones de cámara web | Media |
| CN-22 | RF-05 | Escenario | Desde escáner pulsar «Buscar manualmente» e intentar localizar P-001 | Disponer de búsqueda funcional o informar claramente su indisponibilidad; no quedar cargando indefinidamente | Media |

Todos los casos inician con resultado obtenido «Sin ejecutar» y estado «Pendiente». Los casos de integración pasarán a «Bloqueado» al intentar ejecutarlos si faltan el servicio, los datos o la funcionalidad requerida. Si existe ambiente ejecutable y el producto incumple el resultado, registrar «Fallido».

### 6.1 Tabla de decisión para movimientos

| Regla | Cantidad numérica finita y > 0 | Producto y sucursal válidos | Salida | Stock suficiente | Resultado propuesto |
|---|---|---|---|---|---|
| R1 | No | Cualquiera | Cualquiera | Cualquiera | Rechazar sin persistir |
| R2 | Sí | No | Cualquiera | Cualquiera | Rechazar sin persistir |
| R3 | Sí | Sí | No | No relevante | Registrar entrada |
| R4 | Sí | Sí | Sí | Sí | Registrar salida |
| R5 | Sí | Sí | Sí | No | Rechazar sin stock negativo |

Añadir la regla de unidad y precisión de CN-14. Esta tabla es una especificación propuesta: el cliente actual solo comprueba cantidad no vacía, numérica y mayor que cero; las demás reglas requieren verificación e implementación en cliente o servidor según corresponda.

## 7. Diseño de caja blanca — técnicas basadas en estructura

Preparar un arnés de componentes y servicios con dobles de API, navegación, AsyncStorage, cámara y temporizadores. Las pruebas de funciones internas deben disparar el comportamiento a través del componente o aislar la lógica en una unidad comprobable. La tabla siguiente es el diseño; no implica que el arnés exista.

| ID | Archivo / unidad | Técnica y rutas por cubrir | Verificación esperada |
|---|---|---|---|
| CB-01 | ConsentScreen: canContinue / handleContinue | Ramas; cuatro combinaciones de aceptación | No invocar acceptConsents con falta de aceptación; invocarlo con ambas y limpiar error |
| CB-02 | LoginScreen: validate / handleLogin | Ramas; correo vacío, contraseña vacía, ambos vacíos, ambos presentes | Bloquear inválidos; con ambos presentes, el código actual invoca login(email) después de 1000 ms. Registrar que esto no verifica credenciales reales |
| CB-03 | RegisterMovementScreen: validate / handleSubmit | Decisiones y condiciones; '', abc, 0, -1, 1; éxito y rechazo de API | Inválidos: cero peticiones. Válido: cantidad numérica; éxito: toast y goBack; error: toast y sin goBack; ambos: retirar carga en finally |
| CB-04 | ScanProductScreen: handleBarcodeScanned | Ramas; scanned true, éxito, NOT_FOUND y otro error | Con bloqueo activo no consultar; éxito navega con producto; errores muestran mensaje; reactivar escaneo tras 2000 ms |
| CB-05 | RootNavigator | Ramas; loading, sin usuario, usuario sin sucursal, usuario con sucursal; consentimiento sí/no | Mostrar retorno nulo durante carga; después el flujo que corresponde al estado |
| CB-06 | apiClient: interceptor de respuesta | Ramas; éxito, 401, 403, 422, 404, 500 y error sin response | Conservar respuesta exitosa; rechazar con tipo UNAUTHORIZED, FORBIDDEN, VALIDATION, NOT_FOUND, SERVER_ERROR o NETWORK_ERROR; 422 conserva errors |
| CB-07 | AuthContext: hydrateAuthState / login / logout | Ramas y estados; almacenamiento disponible o fallido, consentimiento true/otro, email presente/ausente | Finalizar carga aun ante error; login crea operario local; logout borra usuario y sucursal; comprobar que el rol es fijo en esta versión |
| CB-08 | HistoryScreen: fetchHistory | Ramas; con/sin productId, respuesta data.data/data, rechazo | Enviar filtro solo cuando corresponde; mapear respuesta esperada; informar error y limpiar loading y refreshing |
| CB-09 | ProductDetailScreen: stockColor y carga | Ramas; producto ausente; stock 4, 5, 6, 7.5 y 8 con mínimo 5; initialProduct/productId | Cubrir sin producto, peligro (<=5), aviso (>5 y <=7.5) y éxito (>7.5); probar carga por ID, éxito y error. 7.5 es dato técnico para la rama, no valida fracciones de negocio |
| CB-10 | AppButton: disabled || loading | Tabla de verdad con cobertura de decisiones | Solo false/false permite pulsación; las otras tres combinaciones deshabilitan botón; loading muestra indicador |
| CB-11 | inventoryService: getProducts / getProductByBarcode / registerMovement | Sentencias y propagación de parámetros | Enviar sucursal, código y payload correctos. Probar getProducts(1, {branch_id: 2}) para registrar que el spread actual sobrescribe la sucursal; validar autorización en servidor |
| CB-12 | AlertsScreen: markAlertRead | Ramas; petición confirmada o rechazada | Retirar alerta local solo tras éxito; mantenerla y mostrar error ante rechazo |

### 7.1 Caso desarrollado: CB-03 — validación y envío de movimiento

1. Montar el componente con P-001, sucursal 1 y dobles observables de servicio, toast, loader y navegación.
2. Introducir cada valor inválido por separado: '', abc, 0 y -1; pulsar registrar. Verificar mensaje de cantidad y cero llamadas al servicio.
3. Introducir 5 con notas «   » y ubicación vacía; resolver la petición. Comprobar `quantity: 5`, `notes: null`, `location: null`, tipo e identificadores; éxito y regreso; retirada de carga.
4. Repetir con notas « Recepción QA » y pasillo A1. Comprobar recorte de notas y objeto de ubicación.
5. Rechazar la petición con un error controlado. Comprobar toast de error, ausencia de goBack y retirada de carga.
6. Añadir inyección de Infinity y ausencia de identificadores para documentar brechas respecto a las reglas propuestas. No confundir reproducir el comportamiento actual con demostrar que cumple el requisito de negocio.

**Estado:** pendiente; **resultado real:** sin ejecutar; **evidencias previstas:** informe del arnés, llamadas al doble e informe de cobertura.

### 7.2 Medición de cobertura

| Indicador | Fórmula | Meta propuesta |
|---|---|---|
| Sentencias | Sentencias ejecutadas / sentencias instrumentadas × 100 | >= 80 % en módulos seleccionados |
| Ramas | Ramas ejecutadas / ramas instrumentadas × 100 | >= 80 % en módulos seleccionados |
| Decisiones críticas de acceso y movimientos | Resultados verdadero/falso ejercitados / resultados identificados × 100 | 100 % de las decisiones definidas como críticas |
| Requisitos críticos | Requisitos críticos con al menos un caso ejecutado / total de requisitos críticos × 100 | 100 %; informar por separado su aprobación |

Definir el inventario de módulos antes de medir y documentar exclusiones. No atribuir cobertura de condiciones o MC/DC a un informe que solo mida ramas. No afirmar cobertura total de caminos: se seleccionan rutas relevantes. Cobertura alta no demuestra ausencia de defectos.

## 8. Procedimiento por palabras clave

Propuesta de organización inspirada en 29119-5:2024. Cada palabra necesita contrato de parámetros, precondiciones, acción, salida, tiempo de espera y manejo de error. El ejecutor debe distinguir datos de las acciones. No existe un motor implementado como parte de este documento.

| Palabra clave propuesta | Parámetros | Acción / criterio |
|---|---|---|
| INICIAR_SESION | usuario, referencia_secreto | Autenticar contra ambiente indicado y verificar resultado |
| SELECCIONAR_SUCURSAL | sucursal | Elegir y comprobar contexto activo |
| CONSULTAR_PRODUCTO | codigo | Localizar producto y verificar identificación |
| REGISTRAR_MOVIMIENTO | tipo, cantidad, notas | Enviar una operación y esperar confirmación |
| ACTUALIZAR_PRODUCTO | producto | Obtener estado actualizado para evitar datos obsoletos |
| VERIFICAR_STOCK | esperado | Comparar existencias con valor esperado |
| VERIFICAR_HISTORIAL | producto, tipo, cantidad | Confirmar una sola operación persistida |
| CERRAR_SESION | Sin parámetros | Salir y verificar estado de acceso |

Ejemplo de procedimiento reutilizable para CN-10, con stock inicial restaurado a 20:

| Paso | Palabra clave | Datos | Resultado esperado |
|---|---|---|---|
| 1 | INICIAR_SESION | Usuario QA y referencia a su secreto | Sesión válida |
| 2 | SELECCIONAR_SUCURSAL | Centro | Sucursal 1 activa |
| 3 | CONSULTAR_PRODUCTO | MST-QA-001 | P-001 localizado |
| 4 | REGISTRAR_MOVIMIENTO | entrada, 5, Recepción QA | Operación confirmada |
| 5 | ACTUALIZAR_PRODUCTO | P-001 | Datos actualizados |
| 6 | VERIFICAR_STOCK | 25 | Stock igual a 25 |
| 7 | VERIFICAR_HISTORIAL | P-001, entrada, 5 | Un movimiento de la ejecución |
| 8 | CERRAR_SESION | — | Acceso cerrado |

Registrar resultado y evidencia por paso y por procedimiento; ante un paso bloqueante fallido, marcar los dependientes como no ejecutados. Restaurar los datos con el procedimiento QA al terminar.

## 9. Evaluación de calidad con SQuaRE

ISO/IEC 25010:2023 define nueve características del modelo de calidad de producto. Se utiliza esa edición para evitar mezclarla con el modelo anterior. Las traducciones siguientes son de trabajo. La selección de indicadores y umbrales es propia del proyecto, no una reproducción de las métricas normativas de ISO/IEC 25023. Las mediciones de esa referencia de 2016 necesitan una correspondencia explícita con el modelo de 2023.

| Característica | Aplicación y método de evaluación | Indicador / meta propuesta | Evidencia |
|---|---|---|---|
| Adecuación funcional | Verificar consulta, entradas, salidas, alertas e historial | 100 % de casos críticos aprobados; >=95 % de todos los aplicables planificados | Casos y comprobación independiente del inventario |
| Eficiencia de desempeño | Medir consultas y movimientos con datos y red definidos | Percentil 95 <=3 s por operación confirmada; 30 repeticiones por operación y plataforma, informando todos los tiempos | Tiempos, errores, volumen de datos y condiciones de red |
| Compatibilidad | Evaluar intercambio con la API y coexistencia con otras apps en plataformas admitidas | Todos los contratos críticos correctos; sin interrupciones reproducibles por coexistencia en escenarios definidos | Respuestas API y escenarios por plataforma |
| Capacidad de interacción | Operarios completan escaneo y movimiento; comprobar lector de pantalla, mensajes y teclado | Al menos 4 de 5 usuarios completan cada tarea sin ayuda; controles principales etiquetados y alcanzables | Guion, observación, tiempos y revisión de accesibilidad |
| Fiabilidad | Provocar desconexión, error 500 y reinicio; reconciliar operaciones inciertas | Cero operaciones perdidas o duplicadas en 20 intentos controlados; carga recuperable en cada escenario | Bitácora y conciliación stock/historial |
| Seguridad | Probar credenciales inválidas, permisos y aislamiento por sucursal en servicio real QA | 100 % de escenarios de acceso indebido rechazados y cero exposición de secretos en evidencias | Respuestas, estado de sesión y revisión de registros |
| Mantenibilidad | Revisar módulos y medir pruebas aisladas de decisiones críticas | Metas de cobertura de sección 7.2 satisfechas; dependencias sustituibles para pruebas | Informe de cobertura y revisión técnica |
| Flexibilidad | Instalar y configurar la app en los ambientes incluidos; comprobar adaptación de pantalla | Instalación/inicio y flujos críticos correctos en toda la matriz aprobada | Registro de compilaciones, configuraciones y dispositivos |
| Seguridad operacional (safety) | Analizar consecuencias del inventario incorrecto en el contexto real de uso | No permitir confirmaciones ambiguas ni salidas fuera de la regla aprobada; si no hay riesgos de daño relevantes, justificar no aplicabilidad | Análisis de riesgos y casos de validación de movimientos |

Para desempeño se propone usar 100 productos y 200 movimientos por sucursal, red estable y el mismo servicio QA; registrar dispositivo, latencia, tasa de error y tamaño de respuesta. Separar preparación y calentamiento de las 30 mediciones. Informar muestras y método del percentil. El timeout del cliente (15000 ms en el código revisado) no es un objetivo aceptable de desempeño.

Si una métrica no se mide, consignar «No evaluada». La aceptación global exige satisfacer los criterios de salida y los objetivos de calidad acordados; un promedio favorable no compensa un fallo crítico de autenticación o integridad de inventario.

## 10. Matriz resumida de trazabilidad

| Requisito | Caja negra | Caja blanca | Calidad relacionada |
|---|---|---|---|
| RF-01 | CN-01 | CB-01, CB-07 | Interacción, fiabilidad |
| RF-02, RF-03 | CN-02 a CN-05 | CB-02, CB-05 a CB-07 | Seguridad, adecuación funcional |
| RF-04 | CN-06, CN-20 | CB-05, CB-11 | Seguridad, compatibilidad |
| RF-05 | CN-07 a CN-09, CN-22 | CB-04 | Interacción, fiabilidad |
| RF-06 | CN-07, CN-10, CN-11 | CB-09 | Adecuación funcional |
| RF-07, RF-08 | CN-10 a CN-15 | CB-03, CB-10, CB-11 | Adecuación funcional, fiabilidad, seguridad operacional |
| RF-09 | CN-16 | CB-12 | Adecuación funcional |
| RF-10 | CN-17 | CB-08 | Adecuación funcional |
| RF-11 | CN-19 | CB-05, CB-07 | Seguridad |
| RNF-01 | CN-18 | CB-03, CB-06, CB-08 | Fiabilidad |
| RNF-02 | CN-21 | Revisión de configuración | Compatibilidad, flexibilidad, interacción |
| RNF-03 | CN-20 | CB-06, CB-11; añadir pruebas del servidor cuando esté disponible | Seguridad |

Mantener la matriz bidireccional al agregar o cambiar casos. La cobertura de RNF requiere además las actividades de medición de la sección 9.

## 11. Registro de ejecución

| Ejecución | Caso / versión | Build / commit | Plataforma / ambiente | Fecha y ejecutor | Resultado obtenido | Estado | Evidencia / incidencia |
|---|---|---|---|---|---|---|---|
| Por asignar | CN-10 / 1.0 | Por registrar | Por registrar | Por registrar | Sin ejecutar | Pendiente | Sin evidencia |
| Por asignar | CB-03 / 1.0 | Por registrar | UNIT / por preparar | Por registrar | Sin ejecutar | Pendiente | Sin evidencia |

Asignar ID único a cada ejecución; no sobrescribir una ejecución fallida cuando se repita. Guardar capturas y registros con ID del caso, plataforma y ejecución. Ocultar contraseñas, tokens y datos personales.

## 12. Registro de incidencias

| Campo | Valor por completar |
|---|---|
| ID / título | DEF-MST-___ / __________________ |
| Origen | Caso ejecutado o revisión estática |
| Versión / ambiente / plataforma | __________________ |
| Requisito y caso vinculados | __________________ |
| Precondiciones / pasos / datos | __________________ |
| Resultado esperado / observado | __________________ |
| Severidad / prioridad | Crítica, alta, media o baja / orden de atención |
| Evidencias y frecuencia | __________________ |
| Responsable / estado | Nuevo, analizado, en corrección, listo para repetir, cerrado o reabierto |
| Corrección / repetición / regresión | Commit y ejecuciones de verificación |

Severidad propuesta: crítica si permite acceso indebido o corrupción importante de inventario; alta si bloquea una función central sin alternativa; media si afecta un flujo con alternativa; baja si es principalmente visual. Prioridad y severidad deben registrarse por separado.

### 12.1 Observaciones de revisión estática para seguimiento

No son fallos reproducidos en dispositivo; deben confirmarse mediante las pruebas indicadas.

| Observación | Evidencia en código | Acción / caso |
|---|---|---|
| Acceso simulado y rol fijo | LoginScreen.handleLogin y AuthContext.login no verifican contraseña ni rol en servidor | Diferenciar demo e integración; CN-03 y CN-04 |
| Licencia sin verificación | LicenseCheckScreen solo espera 500 ms y redirige | Implementar/verificar contrato; CN-05 |
| Sucursales de demostración | BranchSelectionScreen usa demoBranches | Validar permisos y listado del servicio; CN-06 y CN-20 |
| Sesión no invalidada por el interceptor 401 | apiClient devuelve UNAUTHORIZED, sin actualizar AuthContext | Probar cierre de sesión y flujo de expiración; CB-06 y CN-19, añadiendo escenario específico de 401 |
| Validación de movimientos parcial | validate no comprueba identificadores, finitud, unidad ni stock disponible | Confirmar reglas del servidor; CN-12 a CN-14 y CB-03 |
| Búsqueda manual incompleta en la ruta revisada | Escáner navega con manual:true; ProductDetail no procesa manual y empieza cargando sin producto ni productId | Ejecutar CN-22 y registrar resultado |
| Posible visualización de stock desactualizado | ProductDetail conserva initialProduct; movimiento retorna mediante goBack | Verificar actualización después de registrar; CN-10 y CN-11 |
| Sucursal sobrescribible en getProducts | params se expande después de branch_id | Probar CB-11 y comprobar autorización efectiva del servidor |

## 13. Informe de estado y cierre

| Campo | Contenido |
|---|---|
| ID / período / responsable | __________________ |
| Alcance, versión y ambientes | __________________ |
| Casos planificados aplicables | ____ |
| Aprobados / fallidos / bloqueados / pendientes | ____ / ____ / ____ / ____ |
| No aplicables y justificación | ____ / __________________ |
| Aprobación sobre plan aplicable | Aprobados / planificados aplicables × 100 |
| Avance de ejecución | (Aprobados + fallidos) / planificados aplicables × 100 |
| Cobertura estructural | Herramienta, módulos, sentencias y ramas; adjuntar informe |
| Cobertura de requisitos | Requisitos con ejecución / total; separar requisitos críticos y su aprobación |
| Defectos por severidad | Abiertos, corregidos, verificados y reabiertos |
| Resultados SQuaRE | Indicadores, umbrales, valores y evidencia; marcar no evaluados |
| Desviaciones y riesgos residuales | __________________ |
| Decisión | Aceptado / aceptado con excepciones documentadas / no aceptado |
| Aprobación del responsable | Nombre, fecha y observaciones |

**Estado al elaborar este documento:** se diseñaron 22 escenarios de caja negra y 12 grupos de caja blanca. No se ejecutaron; un grupo parametrizado requiere registros de ejecución para sus variantes. No se determinó la calidad final ni el cumplimiento normativo del producto. Este formato queda listo para completar con compilación, ambiente, datos y evidencias reales.
