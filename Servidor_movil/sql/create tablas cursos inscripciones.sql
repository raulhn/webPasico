CREATE TABLE pasico_movil.curso_inscripcion (
    nid_curso INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(20) NOT NULL DEFAULT 'CURSO',
    descripcion VARCHAR(255) NOT NULL,
    fecha_inicio DATE NULL,
    fecha_fin_inscripcion DATE NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (nid_curso)
);

CREATE TABLE pasico_movil.inscripcion_curso (
    nid_inscripcion INT NOT NULL AUTO_INCREMENT,
    nid_curso INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    primer_apellido VARCHAR(100) NOT NULL,
    segundo_apellido VARCHAR(100) NULL,
    correo VARCHAR(100) NOT NULL,
    telefono VARCHAR(15) NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (nid_inscripcion),
    UNIQUE KEY uk_inscripcion_idempotency_key (idempotency_key),
    CONSTRAINT fk_inscripcion_curso
        FOREIGN KEY (nid_curso) REFERENCES pasico_movil.curso_inscripcion (nid_curso)
);
