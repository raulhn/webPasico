# Concurso de la Canción

## Introducción

Se quiere hacer un desarrollo para un concurso de la canción, la idea es ofrecer un sistema de votación al público que asiste a una actuación en vivo. Una vez finalizada la actuación el público podrá votar por sus tres canciones favoritas a través de la web en Angular ./laDelPasico.

Después de la votación se mostrará un ranking de las canciones según los puntos recibidos y se anunciará la canción ganadora. Si varias canciones empatan con la puntuación máxima, se mostrarán todas ellas como ganadoras. Para ello se puede utilizar como base el componente que se encuentra en ./laDelPasico/src/app/src/lista-ordenada, que actualmente coge una lista de canciones y las ordena de mayor a menor según el número de votos que han recibido, incluyendo una animación de transición para mostrar el cambio en el ranking.

Un concurso puede tener varios pases de la actuación, por ejemplo dos. Cada pase pertenecerá a un concurso ya creado y cada papeleta y ranking se asociarán a un pase concreto, de modo que sus resultados sean independientes.

## Backend

La idea es desarrollar el backend en Node.js, dentro del proyecto ya existente de ./Server. Se adaptará el servicio utilizado por el componente de listado a la nueva tabla de canciones y se incluirán las operaciones de administración y votación.

### Base de datos

Se crearán nuevas tablas de canciones, concursos, asociaciones, pases y papeletas. Las tablas anteriores de canciones y votos no se utilizarán en el nuevo desarrollo ni se migrarán sus datos. No se ha identificado en el código de `Server` un modelo de concursos; deberá definirse antes de implementar esta relación.

Todas las tablas del modelo, incluidas las tablas de asociación, tendrán los campos `fecha_creacion` y `fecha_actualizacion`, de tipo `DATETIME(6)`, gestionados por el servidor o la base de datos. Se usará una referencia temporal común en UTC.

#### CONCURSOS

Se necesita identificar cada concurso y asociarle sus canciones y pases. El administrador de la web podrá crear pases para concursos ya creados.

| Nombre del campo    | Tipo de dato | Descripción                      |
| ------------------- | ------------ | -------------------------------- |
| nid_concurso        | INT          | Identificador único del concurso |
| nombre              | varchar(300) | Nombre del concurso              |
| fecha_creacion      | DATETIME(6)  | Fecha de creación del registro   |
| fecha_actualizacion | DATETIME(6)  | Fecha de última actualización    |

#### CANCIONES_CONCURSO

Tabla que asocia al concurso las canciones que participan en él. Cada canción puede participar en varios concursos, pero solo una vez por concurso.
Una canción asociada a algún concurso no podrá borrarse: primero deberá desasociarse de todos ellos. Las asociaciones de un concurso no podrán modificarse una vez iniciada la votación de cualquiera de sus pases.

| Nombre del campo    | Tipo de dato | Descripción                                                                |
| ------------------- | ------------ | -------------------------------------------------------------------------- |
| nid_cancion         | INT          | Identificador único de la canción                                          |
| nid_concurso        | INT          | Identificador único del concurso, clave foranea hacia la tabla `CONCURSOS` |
| fecha_creacion      | DATETIME(6)  | Fecha de creación de la asociación                                         |
| fecha_actualizacion | DATETIME(6)  | Fecha de última actualización                                              |

#### CANCIONES

| Nombre del campo    | Tipo de dato | Descripción                                                                   |
| ------------------- | ------------ | ----------------------------------------------------------------------------- |
| nid_cancion         | INT          | Identificador único de la canción                                             |
| titulo              | varchar(300) | Nombre de la canción                                                          |
| borrado             | tinyint(1)   | Indica si la canción ha sido eliminada (1) o no (0), mediante borrado lógico. |
| fecha_creacion      | DATETIME(6)  | Fecha de creación del registro                                                |
| fecha_actualizacion | DATETIME(6)  | Fecha de última actualización                                                 |

Una canción puede estar asociada a varios concursos o no estar asociada a ninguno.

#### PASES

Se necesita una tabla para identificar cada pase, asociarlo a su concurso y controlar el estado de su votación: pendiente, abierta o cerrada. El administrador de la web podrá crear pases y la administración podrá abrir y cerrar la votación de cada pase.

| Nombre del campo    | Tipo de dato | Descripción                                                                                         |
| ------------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| nid_pase            | INT          | Identificador único del pase                                                                        |
| nid_concurso        | INT          | Identificador único del concurso al que pertenece el pase, clave foranea hacia la tabla `CONCURSOS` |
| nombre              | varchar(300) | Nombre del pase, por ejemplo "Pase 1"                                                               |
| estado              | varchar(20)  | Estado de la votación del pase: pendiente, abierta o cerrada.                                       |
| fecha_cambio_estado | DATETIME(6)  | Fecha del último cambio de estado, fijada por el servidor o la base de datos                        |
| fecha_creacion      | DATETIME(6)  | Fecha de creación del registro                                                                      |
| fecha_actualizacion | DATETIME(6)  | Fecha de última actualización                                                                       |

#### PAPELETAS

| Nombre del campo    | Tipo de dato | Descripción                                                                 |
| ------------------- | ------------ | --------------------------------------------------------------------------- |
| nid_papeleta        | INT          | Identificador único de la papeleta                                          |
| nid_pase            | INT          | Identificador único del pase, clave foranea a la tabla `PASES`              |
| nid_cancion_1       | INT          | Identificador de la primera canción, clave foranea a latabla `CANCIONES`    |
| nid_cancion_2       | INT          | Identificador de la segunda canción, clave foranea a latabla `CANCIONES`    |
| nid_cancion_3       | INT          | Identificador de la tercera canción , clave foranea a latabla `CANCIONES`   |
| clave_idempotencia  | varchar(100) | Clave de idempotencia asociada a la papeleta                                |
| fecha_creacion      | DATETIME(6)  | Fecha de registro de la papeleta, fijada por el servidor o la base de datos |
| fecha_actualizacion | DATETIME(6)  | Fecha de última actualización                                               |

Se necesita una nueva tabla con una fila por papeleta aceptada. Cada fila incluirá el identificador del pase, los identificadores de las tres canciones en orden de preferencia y la clave de idempotencia. La clave tendrá una restricción única y se asociará a la papeleta completa, no a cada canción.

Las tres canciones deben ser distintas y existir sin estar borradas. El servidor asignará 12 puntos a la primera preferencia, 10 a la segunda y 8 a la tercera.

### Logica

- REGISTRAR_VOTACION: Se recibe el identificador del pase, las tres canciones ordenadas por preferencia y una clave de idempotencia. Se valida que el pase esté abierto y que las canciones sean distintas, pertenezcan al concurso del pase y estén disponibles. Se registra la papeleta en una transacción; las puntuaciones se calculan a partir de las papeletas, sin actualizar contadores de puntos.

- El voto deberá recibirse y quedar registrado en el servidor antes del cierre; no se aceptarán nuevas papeletas después del cierre aunque el navegador las haya enviado antes. Se usará la fecha del servidor o de la base de datos, no la del navegador. La fecha de registro de la papeleta se comparará con `fecha_cambio_estado` del cierre: no podrá ser posterior a ella. El registro y el cierre se coordinarán mediante el control de concurrencia descrito a continuación.

- Control de concurrencia: las operaciones que puedan entrar en conflicto actualizarán condicionalmente `fecha_actualizacion` del registro compartido, comparándola con el valor leído, dentro de la misma transacción que valida y efectúa el cambio. Si la comparación falla, se revertirá y se reintentará con datos actualizados o se comunicará el conflicto. Cada actualización concurrente deberá generar un valor distinto y creciente, incluso si dos operaciones ocurren en el mismo microsegundo; no basta con comparar fechas leídas sin una actualización condicional atómica.

  El voto y el cierre coordinarán el registro del pase; la apertura y los cambios de asociaciones coordinarán el concurso; y la asociación y el borrado coordinarán la canción. Cuando se requieran varios registros se actualizarán en un orden consistente, y las validaciones se realizarán con datos vigentes dentro de la transacción. Esto también protegerá la restricción de tres canciones al abrir un pase.

- Ante un reintento con la misma clave y los mismos datos, se devolverá el resultado de la papeleta ya registrada sin volver a sumar puntos. Si la clave se reutiliza con datos diferentes, se rechazará la petición.

- REGISTRAR_CANCION: Se recibe el concurso y el nombre de la canción, se crea la canción y se asocia al concurso. Su puntuación será 0 mientras no reciba puntos en las papeletas. Solo se podrán registrar canciones antes de que se abra la votación de cualquier pase del concurso. Solo el administrador podrá registrar nuevas canciones.

- ASOCIAR_CANCION: El administrador asocia una canción existente y no borrada a un concurso, siempre que no esté ya asociada y no haya comenzado la votación de ninguno de sus pases.

- DESASOCIAR_CANCION: El administrador desasocia una canción de un concurso, siempre que no haya comenzado la votación de ninguno de sus pases. La canción y sus asociaciones con otros concursos se conservan.

- ELIMINAR_CANCION: El administrador solicita el borrado lógico de una canción. Solo se permitirá si no está asociada a ningún concurso; en caso contrario, deberá desasociarse primero de todos ellos.

- CREAR_CONCURSO: el administrador de la web crea un concurso nuevo.

- CREAR_PASE: El administrador de la web crea un pase asociado a un concurso existente. Se seleccionarán el concurso asociado entre los que ya existentes

- ABRIR_PASE: El administrador abre la votación de un pase pendiente si el concurso tiene al menos tres canciones asociadas y disponibles. Se registra la fecha del cambio de estado.

- CERRAR_PASE: El administrador cierra la votación de un pase abierto y se registra la fecha del cambio de estado. Desde entonces no se admiten nuevas papeletas y el ranking queda pendiente de mostrarse.

- OBTENER_CONCURSOS: Se devuelve la lista de concursos existentes.

- OBTENER_PASES: Se devuelve la lista de pases existentes para un concurso.

- OBTENER_RESULTADOS: Se devuelve el ranking de canciones para un pase cerrado, mostrando todas las canciones empatadas con la puntuación máxima como ganadoras. Si no hay votaciones para ese concurso y pase, se mostrará un mensaje indicando que no hay resultados disponibles. Los resultados será la suma de puntos obtenidos por cada canción en todas las papeletas registradas para ese pase.

### Servlets

- REGISTRAR_VOTACION: Función que recibe la papeleta completa y llama a la lógica para registrarla. Una cookie por pase indicará en el navegador que ya se ha votado en ese pase. Se acepta que borrar las cookies o utilizar otro navegador permita volver a votar; no se exigirá registro a los asistentes. La cookie es una limitación práctica, no una garantía de un voto por persona. La clave de idempotencia se conservará para reintentar la misma petición y evitar duplicados por reintentos. La cookie incluirá un token JWT firmado con una clave secreta del servidor, con el identificador de la papeleta, el pase, las tres canciones ordenadas y su fecha de expiración.

  La cookie tendrá una duración de un día. La clave de firma se configurará en el servidor mediante `CONCURSO_JWT_SECRET`, sin incluir su valor en el código. La papeleta y su clave de idempotencia se conservarán en `localStorage` hasta confirmar el resultado, para poder reintentar incluso después de cerrar el navegador.

  Al recibir un intento de voto, el servidor verificará la firma y la expiración del token y comprobará que sus datos coinciden con una papeleta registrada en la base de datos para ese pase. Si existe, comunicará que ya hay un voto previo y no registrará otro. Antes de aplicar esta comprobación o rechazar por cierre, resolverá los reintentos idempotentes: con la misma clave y datos devolverá la confirmación de la papeleta existente; con datos distintos rechazará la petición.

- COMPROBAR_VOTO: Endpoint que recibe el identificador del pase y comprueba la cookie correspondiente. El servidor verificará la firma y expiración del token y contrastará sus datos con la papeleta almacenada para ese pase. Indicará si existe un voto previo válido, sin exponer los datos de la papeleta.

- REGISTRAR_CANCION: Servlet que recibe el concurso y el nombre de la canción y llama a la lógica para crearla y asociarla. Solo existe un usuario, que es el administrador; el servidor comprobará la sesión y el rol de administrador.

- ASOCIAR_CANCION y DESASOCIAR_CANCION: Servlets que comprueban la sesión y el rol de administrador antes de modificar la relación entre canción y concurso.

- ELIMINAR_CANCION: Servlet que comprueba la sesión y el rol de administrador y solicita el borrado lógico de una canción no asociada a ningún concurso.

- CREAR_PASE: Servlet que comprueba el rol de administrador de la web y crea un pase para el concurso indicado.

- ABRIR_PASE y CERRAR_PASE: Endpoints que comprueban la sesión y el rol de administrador y solicitan la transición correspondiente a la lógica. La apertura exige al menos tres canciones disponibles y el cierre impide registrar nuevas papeletas.

- Los endpoints de consulta deberán excluir las canciones borradas. Los resultados de un pase solo podrán consultarse después del cierre de la votación; esta restricción se aplicará también en el servidor a los endpoints existentes. Las operaciones de administración deberán comprobar la sesión en el servidor.

- CREAR_CONCURSO: Servlet que comprueba el rol de administrador de la web y crea un concurso nuevo.

- OBTENER_CONCURSOS: Servlet que devuelve la lista de concursos existentes.

- OBTENER_PASES: Servlet que devuelve la lista de pases existentes para un concurso.

- OBTENER_RESULTADOS: Servlet que devuelve el ranking de canciones para un pase cerrado, mostrando todas las canciones empatadas con la puntuación máxima como ganadoras. Si no hay votaciones para ese concurso y pase, se mostrará un mensaje indicando que no hay resultados disponibles. Los resultados será la suma de puntos obtenidos por cada canción en todas las papeletas registradas para ese pase.

---

## Frontend

Se requieren nuevos componentes para poder administrar las canciones y para poder votar por ellas. Se utilizará Angular para el desarrollo del frontend sobre el proyecto ya existente en ./laDelPasico.

- LISTADO_CANCIONES: Componente de administración que muestra las canciones de un concurso, permite registrarlas, asociarlas o desasociarlas antes de abrir la votación y ofrece controles para abrir y cerrar la votación de cada pase. El administrador podrá borrar una canción solo cuando no esté asociada a ningún concurso, y crear pases asociados a concursos existentes.

- REGISTRAR_CANCION: Componente que permite registrar una nueva canción, se mostrará un formulario con un campo para introducir el nombre de la canción y un botón para registrar la canción. Al registrar la canción se mostrará un mensaje de confirmación con SweetAlert indicando que la canción se ha registrado correctamente.

- VOTACION_CANCIONES: Componente que permite seleccionar el pase y ordenar tres canciones diferentes por preferencia. Al seleccionar un pase consultará `COMPROBAR_VOTO` y, si el servidor confirma un voto previo, mostrará un mensaje de agradecimiento. En caso contrario, enviará la papeleta completa con una clave de idempotencia y mostrará una confirmación con SweetAlert al registrarla. Las peticiones que utilicen cookies incluirán credenciales.

- LISTADO_ORDENADO: Actualmente ya existe un componente que muestra un listado de las canciones, que al pulsar un botón recupera los votos de las canciones y reordena el listado con una animación. Se adaptará para mostrar el ranking de puntos del pase seleccionado solo cuando esté cerrado, y se mejorarán sus estilos. El servidor también impedirá consultar resultados antes del cierre. Todas las canciones empatadas con la puntuación máxima se mostrarán como ganadoras. En caso de que no hay votaciones para ese concurso y pase mostrará un mensaje indicando que no hay resultados disponibles.

- LISTADO_CONCURSOS: Componente que muestra la lista de concursos existentes y permite seleccionar uno para ver sus pases y canciones.

- LISTADO_PASES: Componente que muestra la lista de pases existentes para un concurso y permite seleccionar uno para ver sus canciones y resultados.

- ADMINISTRACION_CONCURSOS: Componente que permite al administrador de la web crear concursos y pases asociados a concursos existentes, así como asociar y desasociar canciones antes de que comience la votación de cualquiera de sus pases.

---

## Validación

- Comprobar que cada papeleta asigna 12, 10 y 8 puntos en orden de preferencia, y rechazar canciones repetidas, borradas o inexistentes.
- Comprobar que todas las canciones empatadas con la puntuación máxima se muestren como ganadoras.
- Comprobar reintentos y peticiones simultáneas con la misma clave, así como el rechazo de la misma clave con datos diferentes.
- Comprobar la separación de resultados y cookies por pase, el rechazo de votos fuera del periodo abierto y de canciones de otro concurso.
- Comprobar que la apertura y el cierre requieren sesión y rol de administrador, que solo se abre un pase pendiente con al menos tres canciones disponibles y que solo se cierra un pase abierto.
- Comprobar votos y cierre simultáneos: únicamente se aceptan papeletas registradas antes del cierre, usando fechas del servidor o de la base de datos. Un reintento de una papeleta aceptada sigue devolviendo su confirmación después del cierre.
- Comprobar operaciones simultáneas de apertura y cambio de asociaciones, y de asociación y borrado, incluidos conflictos dentro del mismo microsegundo.
- Comprobar la firma, expiración y coincidencia de los datos de la cookie con la papeleta almacenada, y que un voto previo confirmado impida registrar otro desde esa cookie.
- Comprobar el endpoint de voto previo con cookies válidas, ausentes, inválidas, caducadas y correspondientes a otro pase.
- Comprobar la creación y actualización de las fechas de auditoría de cada tabla y de la fecha de cambio de estado del pase.
- Comprobar que no se puedan registrar, asociar ni desasociar canciones de un concurso después de comenzar la votación de cualquiera de sus pases, tampoco tras cerrarla.
- Comprobar que una canción asociada a uno o varios concursos no pueda borrarse, que desasociarla de un concurso no afecte a los demás y que solo pueda borrarse cuando no esté asociada a ninguno.
- Comprobar que solo el administrador pueda asociar, desasociar y borrar canciones.
- Comprobar los permisos de administración y que la creación de pases requiera el rol de administrador de la web.
- Verificar que los resultados no sean accesibles antes del cierre, también mediante los endpoints existentes.
- Verificar que el ranking obtiene los resultados exclusivamente de las papeletas del pase y no utiliza los votos agregados anteriores.
