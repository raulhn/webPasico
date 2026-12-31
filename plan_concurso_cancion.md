# Concurso de la Canción

## Introducción

Se quiere hacer un desarrollo para un concurso de la canción, la idea es ofrecer un sistema de votación al publico al que asiste a una actuación en vivo. Posteriormente una vez finalizada la actuación el publico podrá votar por su canción favorita a través la web en Angular ./laDelPasico.

Después de la votación se mostrará un ranking de las canciones más votadas y se anunciará al ganador del concurso. Para ello se puede utilizar como base el componente que se encuentra en ./laDelPasico/src/app/src/lista-ordenada, que actualmente coge una lista decanciones y las ordena de mayor a menor según el número de votos que han recibido, incluyendo una animación de transición para mostrar el cambio en el ranking.

## Backend

La idea es desarrollar el backend en Node.js, dentro del proyecto ya existente de ./Server. Actualmente el componente de listado de canciones utiliza un servicio para recuperar las canciones, ./Server/servlets/servlet_canciones_eu.js. Habría que incluir nuevas opciones para poder registrar nuevas caciones, incluir una opción de poder votar.

### Base de datos

Ya existen unas tablas en la base de datos para almacenar las canciones y los votos que han recibido. La tabla de canciones tiene los siguientes campos:

#### CANCIONES_EU

| Nombre del campo | Tipo de dato | Descripción                                                                                                                                                                                    |
| ---------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| nid_cancion_eu   | INT          | Identificador único de la canción                                                                                                                                                              |
| titulo           | varchar(300) | Nombre de la canción                                                                                                                                                                           |
| borrado          | tinyint(1)   | Indica si la canción ha sido eliminada (1) o no (0), este es un nuevo campo que todavía no existe en la base de datos, pero se añadirá para poder realizar un borrado lógico de las canciones. |

#### VOTACION_CANCIONES_EU

| Nombre del campo | Tipo de dato | Descripción                                                                                                        |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------------------------------ |
| nid_cancion_eu   | INT          | Identificador de la canción, que hace referencia a la tabla CANCIONES_EU, es tambien clave primaria de esta tabla. |
| votos            | INT          | Contador de votos que ha recibido la canción.                                                                      |
| idempotency_key  | varchar(300) | Clave de idempotencia para evitar que se realice una misma votación dos veces.                                     |

### Logica

- VOTAR_CANCION: Se recibe el id de la canción y se incrementa el contador de votos en la base de datos.

- REGISTRAR_CANCION: Se recibe el nombre de la canción y se añade a la base de datos con un contador de votos inicializado a 0. Solo el administrador del concurso podrá registrar nuevas canciones.

- ELIMINAR_CANCION: Se recibe el id de la canción y se elimina de la base de datos. La idea es que se realice un borrado lógico. Esta operación solo la podrá realizar el administrador del concurso.

### Servlets

- VOTAR_CANCION: Función que recibe el id de la canción y llama a la función de lógica para incrementar el contador de votos en la base de datos. Esta función tambien tendrá en cuenta si la persona ya ha votado por esa canción, para evitar votos duplicados. Esto se realizará generando una cookie en el navegador del usuario que indique que ya ha votado por esa canción. Tambien se registrará un clave de idempotencia, para evitar que se realice una misma votación dos veces

- REGISTRAR_CANCION: Servlet que recibe el nombre de la canción y llama a la función de lógica para añadirla a la base de datos. Esta operación solo podrá ser realizada por el administrador del concurso, el administrador se considerará la persona que ha iniciado sesión en el sistema, esto se puede consultar desde ./Server/servlets/servlet_usuarios.js, con la operación esLogueado. Actualmente no hay un sistema de roles para este servidor, por lo que se considerará administrado cualquier persona que esté logueada.

- ELIMINAR_CANCION: Servlet que recibe el id de la canción y llama a la función de lógica para eliminarla de la base de datos. Esta operación solo podrá ser realizada por el administrador del concurso, el administrador se considerará la persona que ha iniciado sesión en el sistema.

---

## Frontend

Se requieren nuevos componentes para poder administrar las canciones y para poder votar por ellas. Se utilizará Angular para el desarrollo del frontend sobre el proyecto ya existente en ./laDelPasico.

- LISTADO_CANCIONES: Componente que muestra un listado de canciones con su número de votos y un botón para votar por cada canción. Este componente se mostrará al adminstrador, tendrá la opción de registrar una nueva canción o de eliminar una canción ya existente.

- REGISTRAR_CANCION: Componente que permite registrar una nueva canción, se mostrará un formulario con un campo para introducir el nombre de la canción y un botón para registrar la canción. Al registrar la canción se mostrará un mensaje de confirmación con SweetAlert indicando que la canción se ha registrado correctamente.

- VOTACION_CANCIONES: Componente que permite ralizar la votación, se mostrará un listado de las canciones, y se permitirá votar las tres canciones favoritas, teniendo más valor las canciones en primeras posiciones. Al registrar la votación se mostrará una mensaje de confiramción con SweetAlert indicando que la votación se ha registrado correctamente.
  En caso de que la persona ya haya votado se mostrará un mensaje indicando que se agradece su participación y que su voto ya ha sido registrado.

- LISTADO_ORDENADO: Actualmente ya existe un componete que muestra un listado de las canciones, que al pulsar un botón recupera los votos de las canciones y reoordena el listado con una animación. Estaría bien mejorar los estilos del componente para que se vea más atractivo y moderno. Este componente se mostrará al público asistente al concurso, y permitirá ver el ranking de las canciones más votadas.

---
