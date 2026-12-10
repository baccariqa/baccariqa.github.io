import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from scripts.import_linkedin_learning import import_learning, PROFILE


class LearningImportTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.output = self.root / "data" / "linkedin-learning.json"

    def csv(self, lang, name, text):
        path = self.root / lang
        path.mkdir(exist_ok=True)
        (path / name).write_text(text, encoding="utf-8-sig")
        return path

    def read(self):
        return json.loads(self.output.read_text(encoding="utf-8"))["items"]

    def test_archive_reads_only_profile_learning_records(self):
        archive = self.root / "profile.zip"
        with ZipFile(archive, "w") as file:
            file.writestr("Archive/Courses.csv", '\ufeffName,Number\n"Testing, APIs",FAKE-PRIVATE-ID\n')
            file.writestr("Archive/Certificações.csv",
                          'Nome;Autoridade;Data de emissão;URL da credencial;Número da licença\n'
                          'Redes;Example Academy;2024-01;https://example.org/verify/a;PRIVATE-CODE\n')
            file.writestr("Contacts.csv", b"\x82\xffcontact@example.test")
            file.writestr("Learning_History.csv", "Title\nUnfinished private course")
        total = import_learning({"pt": archive}, self.output)
        self.assertEqual(total, 2)
        self.assertEqual(self.read()[0], {"kind": "course", "title": {"pt": "Testing, APIs", "en": ""},
                                          "issuer": "", "issued": "", "expires": "", "url": "", "source": PROFILE})
        self.assertEqual(self.read()[1]["issued"], "2024-01")
        saved = self.output.read_text(encoding="utf-8")
        for private in ("FAKE-PRIVATE-ID", "contact@", "Unfinished", "PRIVATE-CODE"):
            self.assertNotIn(private, saved)

    def test_localizations_match_only_verified_identities(self):
        header = "Name,Authority,Url,License Number\n"
        pt = self.csv("pt", "Certifications.csv", header +
                      "Teste de contrato,Escola,https://example.org/v/1,\n"
                      "Autenticação,Escola,,AB12\nDocker,Academia,,\nSegurança,Escola,,\n")
        en = self.csv("en", "Certifications.csv", header +
                      "Security,Escola,,\nDocker,Academia,,\nAuthentication,Escola,,AB12\n"
                      "Contract testing,School,https://example.org/v/1,\nDocker,Outra escola,,\n")
        args = {"pt": pt, "en": en}
        self.assertEqual(import_learning(args, self.output), 6)
        saved = self.output.read_bytes()
        self.assertEqual(self.read()[0]["title"], {"pt": "Teste de contrato", "en": "Contract testing"})
        self.assertEqual(self.read()[1]["title"]["en"], "Authentication")
        self.assertEqual(self.read()[2]["title"], {"pt": "Docker", "en": "Docker"})
        self.assertEqual(self.read()[3]["title"]["en"], "")
        self.assertEqual(self.read()[4]["title"]["pt"], "")
        import_learning(args, self.output)
        self.assertEqual(saved, self.output.read_bytes())

    def test_reimport_does_not_replace_existing_translation(self):
        pt = self.csv("pt", "Cursos.csv", "Nome,Instituição,URL\nCurso,Escola,https://example.org/course/abc\n")
        en = self.csv("en", "Courses.csv", "Name,Issuer,URL\nOfficial name,School,https://example.org/course/abc\n")
        import_learning({"pt": pt}, self.output)
        import_learning({"en": en}, self.output)
        self.csv("en", "Courses.csv", "Name,Issuer,URL\nDifferent spelling,School,https://example.org/course/abc\n")
        import_learning({"en": en}, self.output)
        self.assertEqual(self.read()[0]["title"], {"pt": "Curso", "en": "Official name"})

    def test_reimport_preserves_descriptions_and_syllabus_and_fills_only_missing_language(self):
        pt = self.csv("pt", "Cursos.csv", "Nome,Instituição,URL\nCurso,Escola,https://example.org/course/abc\n")
        import_learning({"pt": pt}, self.output)
        document = json.loads(self.output.read_text(encoding="utf-8"))
        item = document["items"][0]
        item.update(description={"pt": "Descrição revisada."}, syllabus="https://example.org/syllabus/abc")
        self.output.write_text(json.dumps(document), encoding="utf-8")
        self.csv("pt", "Cursos.csv", "Nome,Instituição,URL,Descrição do curso,URL da ementa\n"
                 "Curso,Escola,https://example.org/course/abc,Outro texto,https://example.org/outro\n")
        en = self.csv("en", "Courses.csv", "Name,Issuer,URL,Course description,Syllabus URL\n"
                      "Course,School,https://example.org/course/abc,Official course overview,\n")
        import_learning({"pt": pt, "en": en}, self.output)
        saved = self.output.read_bytes()
        record = self.read()[0]
        self.assertEqual(record["description"], {"pt": "Descrição revisada.", "en": "Official course overview"})
        self.assertEqual(record["syllabus"], "https://example.org/syllabus/abc")
        self.csv("en", "Courses.csv", "Name,Issuer,URL\nCourse,School,https://example.org/course/abc\n")
        self.assertEqual(import_learning({"en": en}, self.output), 1)
        self.assertEqual(self.output.read_bytes(), saved)

    def test_optional_syllabus_requires_public_https_and_rejects_invalid_description_atomically(self):
        folder = self.csv("en", "Courses.csv", "Name,Description,Course syllabus URL\n"
                          "Course,Course outline,https://example.org/course/outline\n")
        import_learning({"en": folder}, self.output)
        self.assertEqual(self.read()[0]["syllabus"], "https://example.org/course/outline")
        self.assertEqual(self.read()[0]["description"], {"en": "Course outline"})
        source = self.read()[0]
        for invalid in ({"syllabus": "http://example.org/outline"}, {"syllabus": "https://127.0.0.1/outline"},
                        {"description": {"fr": "unexpected locale"}}, {"description": {"pt": 123}}):
            with self.subTest(invalid=invalid):
                self.output.write_text(json.dumps({"items": [{**source, **invalid}]}), encoding="utf-8")
                before = self.output.read_bytes()
                with self.assertRaises(ValueError):
                    import_learning({"en": folder}, self.output)
                self.assertEqual(self.output.read_bytes(), before)

    def test_untranslated_courses_and_issuer_homepage_are_not_translation_keys(self):
        pt = self.csv("pt", "Cursos.csv", "Nome,URL\nSegurança,https://example.org\nDocker,\n")
        en = self.csv("en", "Courses.csv", "Name,URL\nSecurity,https://example.org\nDocker,\n")
        self.assertEqual(import_learning({"pt":pt, "en":en}, self.output), 4)
        saved = self.output.read_bytes()
        self.assertEqual(import_learning({"pt":pt, "en":en}, self.output), 4)
        self.assertEqual(saved, self.output.read_bytes())

    def test_invalid_or_empty_input_and_atomic_failure_keep_base(self):
        folder = self.csv("pt", "Cursos.csv", "Nome\nTestes\n")
        import_learning({"pt": folder}, self.output)
        original = self.output.read_bytes()
        invalid = (
            "", "Nome,Instituição\n", "Email,Telefone\na@example.test,123\n",
            "Name,Nome\nCourse,Curso\n", "Name,Url\n,https://example.org/course\n",
            "Name,Url\nCourse,javascript:alert(1)\n",
            "Name,Url\nCourse,https://user:pass@example.org/verify/1\n",
            "Name,Url\nCourse,https://example.org/verify?access_token=secret\n",
        )
        for bad in invalid:
            with self.subTest(csv=bad):
                self.csv("pt", "Cursos.csv", bad)
                with self.assertRaises(ValueError):
                    import_learning({"pt": folder}, self.output)
                self.assertEqual(original, self.output.read_bytes())
        self.csv("pt", "Cursos.csv", "Nome\nNovo curso\n")
        with patch("scripts.import_linkedin_learning.os.replace", side_effect=OSError("read-only")):
            with self.assertRaises(OSError):
                import_learning({"pt": folder}, self.output)
        self.assertEqual(original, self.output.read_bytes())
        self.assertEqual(list(self.output.parent.iterdir()), [self.output])

    def test_distinct_credentials_for_homonymous_titles_and_invalid_existing_base(self):
        folder = self.csv("en", "Certifications.csv",
                          "Name,Authority,Url,License Number\n"
                          "Testing,School A,https://example.org/verify/a,X\n"
                          "Testing,School B,https://example.org/verify/b,X\n")
        self.assertEqual(import_learning({"en":folder}, self.output), 2)
        self.output.write_text('{"items": [{"title": 12}]}', encoding="utf-8")
        original = self.output.read_bytes()
        with self.assertRaises(ValueError):
            import_learning({"en":folder}, self.output)
        self.assertEqual(original, self.output.read_bytes())

    def test_indistinguishable_private_licenses_abort_and_dated_renewals_are_idempotent(self):
        header = 'Name,Authority,Started On,License Number\n'
        folder = self.csv("pt", "Certificações.csv", header + 'Teste,Escola,,A\nTeste,Escola,,B\n')
        with self.assertRaisesRegex(ValueError, 'Licenças diferentes'):
            import_learning({"pt": folder}, self.output)
        self.assertFalse(self.output.exists())
        self.csv("pt", "Certificações.csv", header + 'Teste,Escola,2024,A\nTeste,Escola,2026,B\n')
        self.assertEqual(import_learning({"pt": folder}, self.output), 2)
        saved = self.output.read_bytes()
        self.assertEqual(import_learning({"pt": folder}, self.output), 2)
        self.assertEqual(self.output.read_bytes(), saved)

    def test_preserves_existing_completeness_metadata(self):
        folder = self.csv("pt", "Cursos.csv", "Nome\nNovo curso\n")
        self.output.parent.mkdir(parents=True)
        self.output.write_text(json.dumps({"items": [], "complete": False}), encoding="utf-8")
        import_learning({"pt": folder}, self.output)
        document = json.loads(self.output.read_text(encoding="utf-8"))
        self.assertIs(document["complete"], False)
        self.assertEqual(len(document["items"]), 1)

    def test_imports_and_preserves_verified_expiration(self):
        for header in ("Finished On", "Expiration Date", "Fim"):
            with self.subTest(header=header):
                self.output.unlink(missing_ok=True)
                folder = self.csv("en", "Certifications.csv", f"Name,Authority,Started On,{header},URL\n"
                                  "Testing,Academy,2022,2025,https://example.org/verify/xy\n")
                import_learning({"en": folder}, self.output)
                expected = self.read()[0].copy()
                self.assertEqual(expected["expires"], "2025")
                self.csv("en", "Certifications.csv", "Name,Authority,URL\nTesting,Academy,https://example.org/verify/xy\n")
                import_learning({"en": folder}, self.output)
                self.assertEqual(self.read()[0], expected)


if __name__ == "__main__":
    unittest.main()
