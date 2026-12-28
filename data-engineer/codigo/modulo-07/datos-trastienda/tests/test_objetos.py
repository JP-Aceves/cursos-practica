from ingesta import objetos


def test_claves_conservan_la_carpeta_y_usan_barras(tmp_path):
    lago = tmp_path / "lake" / "raw" / "api"
    lago.mkdir(parents=True)
    (lago / "a.parquet").write_bytes(b"1234")
    assert list(objetos.claves_locales(tmp_path / "lake")) == ["lake/raw/api/a.parquet"]


def test_subir_dos_veces_no_sube_nada_la_segunda(tmp_path):
    lago = tmp_path / "lake"
    lago.mkdir()
    (lago / "a.parquet").write_bytes(b"1234")
    (lago / "b.parquet").write_bytes(b"12")
    locales = objetos.claves_locales(lago)
    assert objetos.pendientes(locales, {}) == ["lake/a.parquet", "lake/b.parquet"]
    ya = {"lake/a.parquet": 4, "lake/b.parquet": 2}
    assert objetos.pendientes(locales, ya) == []
    assert objetos.pendientes(locales, {"lake/a.parquet": 4, "lake/b.parquet": 9}) == ["lake/b.parquet"]
