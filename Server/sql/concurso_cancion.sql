CREATE TABLE pasico.concursos (
  nid_concurso INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(300) NOT NULL,
  fecha_creacion DATETIME(6) NOT NULL,
  fecha_actualizacion DATETIME(6) NOT NULL,
  PRIMARY KEY (nid_concurso)
) ENGINE=InnoDB;

CREATE TABLE pasico.canciones (
  nid_cancion INT NOT NULL AUTO_INCREMENT,
  titulo VARCHAR(300) NOT NULL,
  borrado TINYINT(1) NOT NULL DEFAULT 0,
  fecha_creacion DATETIME(6) NOT NULL,
  fecha_actualizacion DATETIME(6) NOT NULL,
  PRIMARY KEY (nid_cancion)
) ENGINE=InnoDB;

CREATE TABLE pasico.canciones_concurso (
  nid_cancion INT NOT NULL,
  nid_concurso INT NOT NULL,
  fecha_creacion DATETIME(6) NOT NULL,
  fecha_actualizacion DATETIME(6) NOT NULL,
  PRIMARY KEY (nid_cancion, nid_concurso),
  CONSTRAINT fk_canciones_concurso_cancion
    FOREIGN KEY (nid_cancion) REFERENCES pasico.canciones (nid_cancion),
  CONSTRAINT fk_canciones_concurso_concurso
    FOREIGN KEY (nid_concurso) REFERENCES pasico.concursos (nid_concurso)
) ENGINE=InnoDB;

CREATE TABLE pasico.pases (
  nid_pase INT NOT NULL AUTO_INCREMENT,
  nid_concurso INT NOT NULL,
  nombre VARCHAR(300) NOT NULL,
  estado VARCHAR(20) NOT NULL,
  fecha_cambio_estado DATETIME(6) NOT NULL,
  fecha_creacion DATETIME(6) NOT NULL,
  fecha_actualizacion DATETIME(6) NOT NULL,
  PRIMARY KEY (nid_pase),
  CONSTRAINT fk_pases_concurso
    FOREIGN KEY (nid_concurso) REFERENCES pasico.concursos (nid_concurso)
) ENGINE=InnoDB;

CREATE TABLE pasico.papeletas (
  nid_papeleta INT NOT NULL AUTO_INCREMENT,
  nid_pase INT NOT NULL,
  nid_cancion_1 INT NOT NULL,
  nid_cancion_2 INT NOT NULL,
  nid_cancion_3 INT NOT NULL,
  clave_idempotencia VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  fecha_creacion DATETIME(6) NOT NULL,
  fecha_actualizacion DATETIME(6) NOT NULL,
  PRIMARY KEY (nid_papeleta),
  UNIQUE KEY uq_papeletas_clave_idempotencia (clave_idempotencia),
  CONSTRAINT fk_papeletas_pase
    FOREIGN KEY (nid_pase) REFERENCES pasico.pases (nid_pase),
  CONSTRAINT fk_papeletas_cancion_1
    FOREIGN KEY (nid_cancion_1) REFERENCES pasico.canciones (nid_cancion),
  CONSTRAINT fk_papeletas_cancion_2
    FOREIGN KEY (nid_cancion_2) REFERENCES pasico.canciones (nid_cancion),
  CONSTRAINT fk_papeletas_cancion_3
    FOREIGN KEY (nid_cancion_3) REFERENCES pasico.canciones (nid_cancion)
) ENGINE=InnoDB;
