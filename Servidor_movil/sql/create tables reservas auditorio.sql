CREATE TABLE pasico_movil.eventos (
  id_evento INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  fecha DATETIME NOT NULL,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE pasico_movil.reservas (
  id_reserva INT AUTO_INCREMENT PRIMARY KEY,
  id_evento INT NOT NULL,
  nombre VARCHAR(50) NOT NULL,
  primer_apellido VARCHAR(50) NOT NULL,
  segundo_apellido VARCHAR(50),
  telefono VARCHAR(15),
  email VARCHAR(300) NOT NULL,
  tipo VARCHAR(20) NOT NULL DEFAULT 'ONLINE',
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  estado ENUM('PENDIENTE', 'CONFIRMADA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
  CONSTRAINT fk_reservas_eventos FOREIGN KEY (id_evento) REFERENCES pasico_movil.eventos(id_evento)
);

CREATE TABLE pasico_movil.asiento_reserva (
  id_asiento_reserva INT AUTO_INCREMENT PRIMARY KEY,
  id_reserva INT NOT NULL,
  num_asiento INT NOT NULL,
  tipo VARCHAR(15) NOT NULL,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asiento_reserva_reservas FOREIGN KEY (id_reserva) REFERENCES pasico_movil.reservas(id_reserva),
  INDEX idx_asiento_reserva_evento (num_asiento, tipo)
);

CREATE TABLE pasico_movil.solicitudes_reserva (
  id_solicitud INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(300) NOT NULL,
  idempotency_key VARCHAR(200) NOT NULL UNIQUE,
  respuesta JSON,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE pasico_movil.validacion_entradas (
  id_validacion INT AUTO_INCREMENT PRIMARY KEY,
  fecha DATE NOT NULL,
  id_reserva INT NOT NULL,
  estado ENUM('VALIDA', 'INVALIDA') NOT NULL,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_validacion_reserva FOREIGN KEY (id_reserva) REFERENCES pasico_movil.reservas(id_reserva),
  INDEX idx_validacion_reserva_fecha (id_reserva, fecha)
);
