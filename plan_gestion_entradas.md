# BACKEND

## Base de datos

El esquema será el de pasico_movil

### Tabla EVENTOS

Esta tabla registrará los distintos eventos para el auditorio

| Nombre              | Tipo         | Comentarios                                                |
| ------------------- | ------------ | ---------------------------------------------------------- |
| ID_EVENTO           | INTEGER      | Identificador del evento, clave primaria y autoincremental |
| NOMBRE              | VARCHAR(100) | Nombre del evento, elemento único                          |
| FECHA               | DATE_TIME    | Fecha del evento                                           |
| FECHA_CREACION      | DATE_TIME    | Fecha de creacion del registro                             |
| FECHA_ACTUALIZACION | DATE_TIME    | Fecha de la última actualización del registro              |

### Tabla RESERVAS

Est tabla estará formada por los siguientes campos

| Nombre              | Tipo         | Comentarios                                                                                           |
| ------------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| ID_RESERVA          | INTEGER      | Identificador de la reserva, clave primaria de la tabla, el cual se auto incrementa en cada insercion |
| ID_EVENTO           | INTEGER      | Id del evento sobre el que se hace la reserva, clave foranea de la tabla EVENTOS                      |
| NOMBRE              | VARCHAR(50)  | Nombre de la persona que hace la reserva, campo obligatorio                                           |
| PRIMER_APELLIDO     | VARCHAR(50)  | Primer apellido de la persona que hace la reserva, campo obligatorio                                  |
| SEGUNDO_APELLIDO    | VARCHAR(50)  | Segundo apellido de la persona que hace la reserva, no es obligatorio                                 |
| TELEFONO            | VARCHAR(15)  | Telefono de la persona que realiza la reserva                                                         |
| EMAIL               | VARCHAR(300) | Correo electrónico de la persona que realiza la reserva, campo obligatorio                            |
| FECHA_CREACION      | DATE_TIME    | Fecha de creacion del registro                                                                        |
| FECHA_ACTUALIZACION | DATE_TIME    | Fecha de la última actualización del registro                                                         |
| ESTADO              | VARCHAR(15)  | Estado de la reserva, puede ser PENDIENTE, CONFIRMADA o CANCELADA                                     |

### Tabla ASIENTO_RESERVA

| Nombre              | Tipo        | Comentarios                                                                           |
| ------------------- | ----------- | ------------------------------------------------------------------------------------- |
| ID_ASIENTO_RESERVA  | INTEGER     | Identificador del asiento de la reserva, clave primaria y auto incremental            |
| ID_RESERVA          | INTEGER     | Referencia de la reserva, foreign key que hace referencia a la tabla de RESERVAS      |
| NUM_ASIENTO         | INTEGER     | Número del asiento                                                                    |
| TIPO                | VARCHAR(15) | Indica si es el patio de butacas o la platea                                          |
| FECHA_CREACION      | DATE_TIME   | Fecha de creacion del registro, se registrará la fecha automaticamente                |
| FECHA_ACTUALIZACION | DATE_TIME   | Fecha de la última actualización del registro, se registrará la fecha automaticamente |

### Tabla SOLICITUDES

Tabla donde se registran las solicitudes

| Nombre              | Tipo         | Comentarios                                                                        |
| ------------------- | ------------ | ---------------------------------------------------------------------------------- |
| EMAIL               | VARCHAR(300) | Email de la persona que hace la reserva                                            |
| IDEMPOTENCY_KEY     | VARCHAR(200) | Clave de idempotencia para evitar varias solicitudes en la misma petición          |
| FECHA_CREACION      | DATE_TIME    | Fecha de creacion del registro, automáticamente se registrará la fecha de creación |
| FECHA_ACTUALIZACION | DATE_TIME    | Fecha de la última actualización del registro, se actualizará automaticamente      |

### Tabla VALIDACION_ENTRADAS

Tabla donde se llevará un registro de las validaciones de entradas

| Nombre              | Tipo      | Comentarios                                                                        |
| ------------------- | --------- | ---------------------------------------------------------------------------------- |
| ID_VALIDACION       | INTEGER   | Identificador de la validación, clave primaria y auto incremental                  |
| FECHA               | DATE      | Fecha de la validación                                                             |
| ID_RESERVA          | INTEGER   | Referencia de la reserva, foreign key que hace referencia a la tabla de RESERVAS   |
| ESTADO              | VARCHAR   | Estado de la validación, puede ser VALIDA o INVALIDA                               |
| FECHA_CREACION      | DATE_TIME | Fecha de creacion del registro, automáticamente se registrará la fecha de creación |
| FECHA_ACTUALIZACION | DATE_TIME | Fecha de la última actualización del registro, se actualizará automaticamente      |

## Servidor

(Path: ./Servidor_movil)

### Estructura

Bajo la anterior estructura para la base de datos se programarán las siguientes funcionalidades para el servidor

Se indica la siguiente estructura para el servidor

```
   |
   |-- LOGICA
   |     |-- BD
   |
   |-- SERVLETS
```

- SERVLETS: Es donde se situarán las implementaciones para las distintas peticiones que se recibiran del servidor, las operaciones GET, POST y PUT que se reciban
- LOGICA: Es donde se incluye la lógica de las reservas, será el encargado de hacer las llamadas al wrapper de base de datos, registrar y recuperar la información que necesiten las implementaciones que se hagan sobre el directorio SERVLETS
- BD: Para todo lo que tenga que ver con la base de datos, se utilizará un wrapper que se encargará de hacer las consultas a la base de datos y devolver los resultados a la lógica del servidor, este wrapper se encuentra en (Path: ./Servidor_movil/logica/base_datos.js)

### Funcionalidades

La referencia del Administrador del Auditorio, corresponderá al rol de ADMINISTRADOR

#### EVENTOS

- CONSULTAR_EVENTOS: Consultará los eventos que se hayan registrado en la base de datos, solo se mostrarán los eventos que aún no hayan pasado, es decir, que la fecha del evento sea mayor a la fecha actual
- CONSULTAR_TODOS_LOS_EVENTOS: Consultará todos los eventos que se hayan registrado en la base de datos, incluyendo los que ya han pasado
- REGISTRAR_EVENTO: Registrará un evento en la base de datos, esta operación solo lo podrá hacer el administrador del auditorio

#### RESERVAS

- REGISTRAR_RESERVA: Registrará una reserva para un determinado evento, incluyendo los asientos que se han reservado, esta reserva se quedará en estado PENDIENTE, el administrador del auditorio podrá confirmar o cancelar la reserva posteriormente. Como comprobación no puede haber dos reservas para el mismo asiento en el mismo evento, por lo que si se intenta registrar una reserva para un asiento que ya esté reservado para ese evento se devolverá un error indicando que el asiento ya está reservado, esto se tiene que tener en consideración para las reservas en estado PENDIENTE o CONFIRMADA, no se tendrá en cuenta reservas con estado CANCELADA. Esta funcionalidad recibirá como parámetros el id del evento, los datos de la persona que hace la reserva y los asientos que se quieren reservar

- CONFIRMAR_RESERVA: Confirmará una reserva que se haya hecho previamente, esta operación solo lo podrá hacer el administrador, una vez revisada la reserva podrá confirmarla o rechazarla. Esta funcionalidad recibirá como parámetro el id de la reserva que se quiere confirmar

- CANCELAR_RESERVA: Cancelará una reserva que se haya hecho previamente, esta operación solo lo podrá hacer el administrador, una vez revisada la reserva podrá cancelarla, una reserva puede ser cancelada tanto si está como PENDIENTE como CONFIRMADA. Esta funcionalidad recibirá como parámetro el id de la reserva que se quiere cancelar

- CONSULTAR_RESERVA: Consultará una reserva que se haya hecho previamente, esta operación la podrá hacer tanto el administrador como la persona que haya hecho la reserva, para ello se pedirá el id de la reserva y el email de la persona que hizo la reserva, si el email coincide con el de la reserva se devolverá la información de la misma

- CONSULTAR_RESERVAS: Consultará las reservas que se hayan hecho para un determinado evento, esta operacion solo la podrá hacer el administrador del auditorio, esta operación recibirá como parámetro el id del evento para el que se quieren consultar las reservas

- ENVIAR_CONFIRMACION_PENDIENTE: Enviará un correo electrónico a la persona que haya hecho la reserva, confirmando que la reserva ha sido registrada correctamente y que se encuentra en estado PENDIENTE, esta operación se hará de manera automática cuando se registre una reserva, para ello se utilizará un servicio de correo electrónico de nodemail.js. Revisar en el proyecto Servidor_movil/logica/nodemail.js

- ENVIAR_CONFIRMACION_CONFIRMADA: Enviará un correo electrónico a la persona que haya hecho la reserva, confirmando que la reserva ha sido confirmada correctamente y que se encuentra en estado CONFIRMADA, esta operación se hará de manera automática cuando se confirme una reserva, para ello se utilizará un servicio de correo electrónico de nodemail.js. Revisar en el proyecto Servidor_movil/logica/nodemail.js

- ENVIAR_CONFIRMACION_CANCELADA: Enviará un correo electrónico a la persona que haya hecho la reserva, confirmando que la reserva ha sido cancelada correctamente y que se encuentra en estado CANCELADA, esta operación se hará de manera automática cuando se cancele una reserva, para ello se utilizará un servicio de correo electrónico de nodemail.js

- GENERAR_ENTRADA: Se generará un PDF con la entrada para el evento, esta operación se hará de manera automática cuando se confirme una reserva, para ello se utilizará una plantilla en RTF que se rellenará con los datos de la reserva y se generará un PDF con la entrada, el PDF se enviará por correo electrónico a la persona que haya hecho la reserva, para ello se utilizará un servicio de correo electrónico de nodemail.js. Para la conversión de RTF a PDF se utilizará la libreria de libreOffice.convertAsync
  El RTF incluirá un código QR que se generará con la libreria de qrcode, este código QR incluirá el id de la reserva y el id del evento, para que cuando se escanee el código QR se pueda consultar la reserva y el evento al que pertenece. Reevisar el funcionamiento de Servidor_movil/servlets/servlets_evaluacion la funcion generar_boletin
  El resultado de esto utilizará la nueva funcionalidad de ADJUNTAR_ARCHIVO para adjuntar el PDF generado al correo electrónico que se enviará a la persona que haya hecho la reserva

- VALIDAR_ENTRADA: Validará una entrada que se haya generado previamente, esta operación la podrá hacer el administrador del auditorio, para ello se pedirá el id de la reserva y el id del evento, si la reserva existe y está en estado CONFIRMADA se devolverá un mensaje indicando que la entrada es válida, en caso contrario se devolverá un mensaje indicando que la entrada no es válida
  Al realizar una validación de entrada se registrará en la tabla VALIDACION_ENTRADAS la fecha de la validación, el id de la reserva y el estado de la validación, que puede ser VALIDA o INVALIDA
  En caso de que la entrada se haya validado más de una vez se indicará que la entrada es valida, pero se anunciará el número de veces que se ha validado la entrada, para ello se consultará la tabla VALIDACION_ENTRADAS y se contará el número de registros que existen para esa reserva y ese evento

#### ENVIO DE CORREOS ELECTRÓNICOS (nodemail.js)

- ADJUNTAR_ARCHIVO: Adjuntará un archivo al correo electrónico que se va a enviar, esta operación se hará de manera automática cuando se genere una entrada, para ello se utilizará un servicio de correo electrónico de nodemail.js. El archivo que se adjuntará será el PDF con la entrada generada previamente.Revisar en el proyecto Servidor_movil/logica/nodemail.js

# FRONTEND

## USUARIOS

(Path: ./laDelPasico/src/app/src)
**Proyecto Angular**
La idea es usar como base los componentes que se encuentran en laDelPasico/src/app/src/CAES, cada Butaca es un asiento que se puede reeservar.
Para facilitar la creación de las filas del auditorio, está el componente bloque-butacas, que permite crear un bloque de butacas con un número determinado de filas y columnas, y con un número determinado de butacas por fila. Este componente se puede utilizar para crear el auditorio completo, o para crear bloques de butacas que se puedan reservar.
Los componentes de patio-butacas y platea, es la disposición del auditorio, aunque los más adecuado sería separar por cada uno de esos componentes las butacas que se encuentran a la izquierda y a la derecha del pasillo, para que se pueda reservar de manera independiente, ya que no se pueden reservar butacas que estén a la izquierda y a la derecha del pasillo, ya que no se pueden cruzar el pasillo para ir a la otra parte del auditorio. Y tambien para que no haya problemas al visualizar el componente en pantallas pequeñas como móviles. Además el aditorio diferencia asientos pares e impares según esten a la izquierda o a la derecha del pasillo, por lo que se puede utilizar esta información para crear un componente que permita reservar asientos de manera independiente según estén a la izquierda o a la derecha del pasillo.

### COMPONENTES

(Path: ./laDelPasico/src/app/src)

- EVENTOS: Pantalla de eventos para el usuario, componente que permite al usuario consultar los eventos que se han registrado en la base de datos, y seleccionar un evento para ver los detalles del mismo, incluyendo la fecha, el nombre del evento y la disponibilidad de asientos. Esta pantalla se comunicará con el servidor para consultar los eventos

- RESERVAS: Pantalla de reservas para el usuario, componente que permite al usuario seleccionar los asientos que quiere reservar, y registrar la reserva. Esta pantalla se comunicará con el servidor para registrar la reserva y enviar el correo electrónico de confirmación.

### SERVICIOS

(Path: ./laDelPasico/src/app/servicios)

- SERVICIO_EVENTOS: Servicio que se encargará de comunicarse con el servidor para consultar los eventos que se han registrado en la base de datos, y devolver la información al componente de eventos

- SERVICIO_RESERVAS: Servicio que se encargará de comunicarse con el servidor para registrar una reserva, y enviar el correo electrónico de confirmación al usuario

## ADMINISTRADOR

(Path: ./Gestor_Movil/gestor_movil/src)
**Proyecto REACT**

### COMPONENTES

(Path: ./Gestor_Movil/gestor_movil/src/componentes)

Los siguientes componentes serán solo accesible para el rol de administrador

- EVENTOS: Pantalla de eventos para el administrador, componente REACT que permite al administrador consultar los eventos que se han registrado en la base de datos, y registrar un nuevo evento. Esta pantalla se comunicará con el servidor para consultar los eventos

- REGISTRAR_EVENTO: Pantalla de registro de eventos para el administrador, componente REACT que permite al administrador registrar un nuevo evento, incluyendo el nombre del evento y la fecha del mismo. Esta pantalla se comunicará con el servidor para registrar el nuevo evento

- RESERVAS: Pantalla de reservas para el administrador, componente REACT que permite al administrador consultar las reservas que se han registrado en la base de datos, y confirmar o cancelar una reserva. Esta pantalla se comunicará con el servidor para consultar las reservas y confirmar o cancelar una reserva

### SERVICIOS

(Path: ./Gestor_Movil/gestor_movil/src/services)

- SERVICIO_EVENTOS: Servicio que se encargará de comunicarse con el servidor para consultar los eventos que se han registrado en la base de datos, y devolver la información al componente de eventos

- SERVICIO_RESERVAS: Servicio que se encargará de comunicarse con el servidor para consultar las reservas que se han registrado en la base de datos, y devolver la información al componente de reservas

## VALIDACION DE ENTRADAS

(Path: ./appPasico/laDelPasico/)
**Proyecto Expo**

### COMPONENTES

(Path: ./appPasico/laDelPasico/componentes)
Esto solo será accesible para el rol de administrador y se utilizará para validar las entradas que se han generado previamente, escaneando el código QR que se encuentra en la entrada.

- VALIDAR_ENTRADA: Pantalla de validación de entradas para el administrador, componente EXPO que permite al administrador validar una entrada escaneando el código QR que se encuentra en la entrada. Esta pantalla se comunicará con el servidor para validar la entrada y mostrar un mensaje indicando si la entrada es válida o no.

Para la creación de la ventana se pueden usar componentes estandar creados para la aplicación que se encuentran en (Path: ./appPasico/laDelPasico/componentes/componentesUI). Además se puede usar la librería react-native-qrcode-scanner para escanear el código QR que se encuentra en la entrada.

En el mensaje de validación que se muestre, se indicará las veces que la entrada ha sido validada

### SERVICIOS

(Path: ./appPasico/laDelPasico/servicios)

- SERVICIO_VALIDACION: Servicio que se encargará de comunicarse con el servidor para validar una entrada escaneando el código QR que se encuentra en la entrada, y devolver la información al componente de validación de entradas
