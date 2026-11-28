from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
SKILL = "mingtest-test-design"
INCLUDED_FILES = ("SKILL.md", "references/case-template.md")


def main() -> None:
    source = ROOT / "skills" / SKILL
    destination = ROOT / "downloads" / f"{SKILL}.zip"
    entries = [(name, (source / name).read_bytes()) for name in INCLUDED_FILES]
    destination.parent.mkdir(exist_ok=True)
    with ZipFile(destination, "w") as archive:
        for name, data in entries:
            info = ZipInfo(f"{SKILL}/{name}")
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    main()
