"""Import LinkedIn profile courses and certifications from local CSV exports."""

import argparse
from contextlib import ExitStack
import csv
from dataclasses import dataclass, field
from io import TextIOWrapper
import ipaddress
import json
import os
from pathlib import Path, PurePosixPath
import sys
import tempfile
import unicodedata
from urllib.parse import parse_qsl, unquote, urlsplit
from zipfile import BadZipFile, ZipFile


DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "data/linkedin-learning.json"
PROFILE = "https://www.linkedin.com/in/baccari/"
FILES = {"courses": "course", "cursos": "course", "certifications": "certification",
         "certificados": "certification", "certificacoes": "certification", "licencas e certificados": "certification",
         "licencas e certificacoes": "certification"}
HEADERS = {
    "title": ("name", "title", "course name", "certification name", "nome", "titulo",
              "nome do curso", "nome da certificacao", "nome do certificado"),
    "issuer": ("authority", "issuer", "issuing organization", "issuing authority", "provider",
               "emissor", "autoridade", "organizacao emissora", "instituicao emissora", "instituicao"),
    "issued": ("started on", "issued on", "issue date", "date issued", "completion date",
               "data de emissao", "data de inicio", "iniciado em", "emitido em", "data de conclusao"),
    "expires": ("finished on", "expiration date", "expiry date", "expires on", "expires", "fim",
                "finalizado em", "data de termino", "data de expiracao", "data de validade", "validade"),
    "url": ("url", "credential url", "certificate url", "course url", "url da credencial",
            "url do certificado", "url do curso"),
    "description": ("description", "course description", "descricao", "descricao do curso"),
    "syllabus": ("syllabus url", "course syllabus url", "url da ementa"),
    "id": ("license number", "credential id", "numero da licenca", "id da credencial"),
}
OPTIONAL = ("issuer", "issued", "expires", "url", "source")
LANGS = ("pt", "en")


def normalized(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def label(value):
    return "".join(char for char in unicodedata.normalize("NFD", normalized(value))
                   if not unicodedata.combining(char))


def public_url(value):
    if not value:
        return ""
    parts = urlsplit(value)
    host = parts.hostname or ""
    if (parts.scheme not in ("http", "https") or "." not in host or parts.username is not None
            or parts.password is not None or "\\" in value or any(c.isspace() or ord(c) < 32 for c in value)
            or parts.port == 0):
        raise ValueError("URL pública HTTP(S) inválida")
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        address = None
    sensitive_keys = {"token", "accesstoken", "refreshtoken", "password", "email", "apikey",
                      "signature", "sig", "session", "sessionid", "xamzsignature", "samlresponse"}
    query = parse_qsl(parts.query, keep_blank_values=True)
    if ((address and not address.is_global) or host.endswith((".local", ".localhost", ".internal"))
            or any(key.lower().replace("_", "").replace("-", "") in sensitive_keys for key, _ in query)
            or "@" in unquote(parts.path + parts.query + parts.fragment)):
        raise ValueError("o campo de URL contém um endereço privado ou informação de acesso")
    return value


def syllabus_url(value):
    if public_url(value) and urlsplit(value).scheme != "https":
        raise ValueError("O link de ementa deve usar HTTPS")
    return value


def localized_text(value):
    return (isinstance(value, dict) and not set(value) - set(LANGS)
            and all(isinstance(text, str) for text in value.values()))


@dataclass
class Entry:
    item: dict
    # Private license numbers exist only during this process. They never enter the JSON.
    licenses: set = field(default_factory=set)


def csv_rows(stream, name, kind, language, source):
    with TextIOWrapper(stream, encoding="utf-8-sig", newline="") as text:
        first = text.readline()
        if not first.strip():
            raise ValueError(f"{name}: cabeçalho ausente")
        dialect = csv.Sniffer().sniff(first, delimiters=",;\t") if any(c in first for c in ",;\t") else csv.excel
        header = [label(cell) for cell in next(csv.reader([first], dialect, strict=True))]
        columns = {key: [i for i, h in enumerate(header) if h in aliases] for key, aliases in HEADERS.items()}
        if len(columns["title"]) != 1 or any(len(indices) > 1 for indices in columns.values()):
            raise ValueError(f"{name}: cabeçalhos obrigatórios ausentes ou ambíguos")
        reader = csv.reader(text, dialect, strict=True)
        for row in reader:
            if not any(cell.strip() for cell in row):
                continue
            fields = {key: row[idx[0]].strip() for key, idx in columns.items() if idx and idx[0] < len(row)}
            if len(row) != len(header) or not fields.get("title"):
                raise ValueError(f"{name}, linha {reader.line_num + 1}: título ausente ou colunas inconsistentes")
            titles = dict.fromkeys(LANGS, "")
            titles[language] = fields["title"]
            item = {"kind": kind, "title": titles, "issuer": fields.get("issuer", ""),
                    "issued": fields.get("issued", ""), "expires": fields.get("expires", ""),
                    "url": public_url(fields.get("url", "")), "source": source}
            if fields.get("description"):
                item["description"] = {language: fields["description"]}
            if fields.get("syllabus"):
                item["syllabus"] = syllabus_url(fields["syllabus"])
            entry = Entry(item)
            identifier = fields.get("id", "").strip()
            if kind == "certification" and item["issuer"] and normalized(identifier) not in ("", "-", "n/a", "none", "na"):
                entry.licenses.add((normalized(item["issuer"]), identifier))
            yield entry


def export_rows(path, language, source):
    result = []
    with ExitStack() as stack:
        if path.is_dir():
            candidates = ((p.name, p) for p in path.rglob("*") if p.is_file() and not p.is_symlink())
            opener = lambda p: p.open("rb")
        else:
            archive = stack.enter_context(ZipFile(path))
            candidates = ((PurePosixPath(member.filename.replace("\\", "/")).name, member)
                          for member in archive.infolist() if not member.is_dir())
            opener = archive.open
        for name, member in candidates:
            filename = Path(name)
            kind = FILES.get(label(filename.stem))
            if kind and filename.suffix.lower() == ".csv":
                with opener(member) as stream:
                    result.extend(csv_rows(stream, name, kind, language, source))
    if not result:
        raise ValueError(f"Exportação {language.upper()} sem cursos ou certificações reconhecidos")
    return result


def existing_entries(output):
    if not output.exists():
        return [], {}
    document = json.loads(output.read_text(encoding="utf-8-sig"))
    if (not isinstance(document, dict) or set(document) - {"items", "complete"}
            or not isinstance(document.get("items"), list)
            or ("complete" in document and not isinstance(document["complete"], bool))):
        raise ValueError("Estrutura da base existente inválida")
    entries = []
    for item in document["items"]:
        if (not isinstance(item, dict) or item.get("kind") not in FILES.values()
                or set(item) - {"kind", "title", "description", "syllabus", *OPTIONAL}
                or not localized_text(item.get("title"))
                or not any(v.strip() for v in item["title"].values())
                or ("description" in item and not localized_text(item["description"]))
                or ("syllabus" in item and not isinstance(item["syllabus"], str))
                or any(not isinstance(item.get(key, ""), str) for key in OPTIONAL)):
            raise ValueError("Registro inválido na base existente")
        for key in OPTIONAL:
            item.setdefault(key, "")
        for key in LANGS:
            item["title"].setdefault(key, "")
        public_url(item["source"])
        public_url(item["url"])
        syllabus_url(item.get("syllabus", ""))
        entries.append(Entry(item))
    metadata = {"complete": document["complete"]} if "complete" in document else {}
    return entries, metadata


def resource(url):
    """A profile, issuer homepage or catalog URL does not identify an individual course."""
    if not url:
        return ""
    parts = urlsplit(url)
    path = parts.path.rstrip("/")
    segments = [p.casefold() for p in path.split("/") if p]
    resource_sections = {"learning", "curso", "cursos", "course", "courses", "credential", "credentials",
                         "verify", "v", "validate", "validar", "certificado", "certificados", "certificate",
                         "certificates", "certification", "certifications", "badge", "badges", "achievements"}
    if not segments:
        return ""
    if (parts.hostname == "linkedin.com" or parts.hostname.endswith(".linkedin.com")) and path.startswith(("/in/", "/company/")):
        return ""
    # An explicit resource path, or a long mixed credential identifier, can
    # distinguish an individual item from an issuer directory or home page.
    last = segments[-1]
    has_id = len(last) >= 10 and any(c.isalpha() for c in last) and any(c.isdigit() for c in last)
    public_id_query = any(key.casefold() in ("id", "courseid", "credentialid", "certid", "code") and value
                          for key, value in parse_qsl(parts.query))
    specific_query = last in resource_sections and public_id_query
    if not specific_query and (last in resource_sections or not (resource_sections.intersection(segments[:-1]) or has_id)):
        return ""
    return parts._replace(netloc=parts.netloc.lower(), path=path).geturl()


def same_entry(left, right):
    a, b = left.item, right.item
    if a["kind"] != b["kind"]:
        return False
    issuer_a, issuer_b = (normalized(x["issuer"]) for x in (a, b))
    if left.licenses & right.licenses:
        return True
    key_a, key_b = resource(a["url"]), resource(b["url"])
    if key_a and key_a == key_b:
        return True
    if issuer_a != issuer_b or (key_a and key_b and key_a != key_b):
        return False
    if a["issued"] and b["issued"] and normalized(a["issued"]) != normalized(b["issued"]):
        return False
    if issuer_a:
        titles_a = {normalized(v) for v in a["title"].values() if v}
        same_title = any(normalized(v) in titles_a for v in b["title"].values() if v)
        if same_title and left.licenses and right.licenses and left.licenses.isdisjoint(right.licenses):
            raise ValueError("Licenças diferentes com o mesmo título e emissor precisam de data ou URL pública distintas")
        return same_title
    # Official Courses.csv often has just Name and Number. Without an issuer,
    # only repeat imports of the same localized record are safe to coalesce.
    return any(a["title"][lang] and normalized(a["title"][lang]) == normalized(b["title"][lang])
               for lang in LANGS) and a["issued"] == b["issued"]


def merge(entries):
    merged = []
    for entry in entries:
        matches = [old for old in merged if same_entry(old, entry)]
        if len(matches) > 1:
            raise ValueError("Mais de uma correspondência para o mesmo curso ou certificado; revise os dados")
        if not matches:
            merged.append(entry)
            continue
        old = matches[0]
        old.licenses.update(entry.licenses)
        for lang in LANGS:
            old.item["title"][lang] = old.item["title"][lang] or entry.item["title"][lang]
        for key in OPTIONAL:
            old.item[key] = old.item[key] or entry.item[key]
        for lang, description in entry.item.get("description", {}).items():
            descriptions = old.item.setdefault("description", {})
            if not descriptions.get(lang):
                descriptions[lang] = description
        if entry.item.get("syllabus") and not old.item.get("syllabus"):
            old.item["syllabus"] = entry.item["syllabus"]
    return {"items": [entry.item for entry in merged]}


def import_learning(exports, output, source=PROFILE):
    source = public_url(source)
    data, metadata = existing_entries(output)
    for language, path in exports.items():
        if language not in LANGS:
            raise ValueError("Idioma inválido")
        data.extend(export_rows(path, language, source))
    if not exports:
        raise ValueError("Informe ao menos uma exportação")
    document = merge(data)
    document.update(metadata)
    content = (json.dumps(document, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    if output.exists() and output.read_bytes() == content:
        return len(document["items"])
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=output.parent, prefix=".learning-", delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, output)
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)
    return len(document["items"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for language in LANGS:
        parser.add_argument("--" + language, type=Path, help=f"Pasta ou ZIP com títulos oficiais em {language}")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--source", default=PROFILE, help="URL pública de origem dos registros")
    args = parser.parse_args()
    exports = {lang: getattr(args, lang) for lang in LANGS if getattr(args, lang)}
    try:
        total = import_learning(exports, args.output, args.source)
    except (ValueError, csv.Error, OSError, BadZipFile, RuntimeError) as error:
        parser.exit(1, f"Erro de importação: {error}\n")
    print(f"Base atualizada com {total} registro(s).")


if __name__ == "__main__":
    main()
