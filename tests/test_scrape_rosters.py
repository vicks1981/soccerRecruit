import json
import unittest
from pathlib import Path

from scripts.scrape_rosters import (
    calculate_need_score,
    normalize_year,
    parse_sidearm_rosters,
    strip_tags,
    validate_dataset,
)


class ScrapeRostersTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repo_root = Path(__file__).resolve().parent.parent
        self.programs_path = self.repo_root / "src" / "data" / "programs.json"
        self.programs = json.loads(self.programs_path.read_text())

    def test_normalize_year(self) -> None:
        self.assertEqual(normalize_year("Fr."), "FR")
        self.assertEqual(normalize_year("First-Year"), "FR")
        self.assertEqual(normalize_year("R-So."), "SO")
        self.assertEqual(normalize_year("Junior"), "JR")
        self.assertEqual(normalize_year("Senior"), "SR")
        self.assertEqual(normalize_year("Graduate Student"), "GR")
        self.assertEqual(normalize_year("Unknown"), "SO")

    def test_calculate_need_score(self) -> None:
        self.assertEqual(calculate_need_score([]), "Unverified")
        self.assertEqual(
            calculate_need_score([{"name": "A", "classYear": "SR"}, {"name": "B", "classYear": "JR"}]),
            "High",
        )
        self.assertEqual(
            calculate_need_score([{"name": "A", "classYear": "SR"}, {"name": "B", "classYear": "FR"}]),
            "High",
        )
        self.assertEqual(
            calculate_need_score([{"name": "A", "classYear": "FR"}, {"name": "B", "classYear": "SO"}]),
            "Medium",
        )
        self.assertEqual(
            calculate_need_score([{"name": "A", "classYear": "SO"}]),
            "Medium",
        )
        self.assertEqual(
            calculate_need_score([{"name": "A", "classYear": "FR"}]),
            "Low",
        )
        self.assertEqual(
            calculate_need_score([
                {"name": "A", "classYear": "FR"},
                {"name": "B", "classYear": "FR"},
                {"name": "C", "classYear": "SO"},
            ]),
            "Low",
        )

    def test_strip_tags_and_parse_sidearm_rosters(self) -> None:
        self.assertEqual(strip_tags("<td><b>Goalkeeper</b> &amp; Captain</td>"), "Goalkeeper & Captain")
        sample_html = """
        <table>
          <tr><td>1</td><td>Jane Keeper</td><td>GK</td><td>Jr.</td></tr>
          <tr><td>9</td><td>Alex Striker</td><td>FWD</td><td>So.</td></tr>
          <tr><td>30</td><td>Sam Gloves</td><td>Goalkeeper</td><td>Sr.</td></tr>
        </table>
        """
        gks = parse_sidearm_rosters(sample_html)
        self.assertEqual(len(gks), 2)
        self.assertEqual(gks[0]["classYear"], "JR")
        self.assertEqual(gks[1]["classYear"], "SR")

    def test_dataset_validates_all_126_programs(self) -> None:
        self.assertEqual(len(self.programs), 126)
        validate_dataset(self.programs_path)


if __name__ == "__main__":
    unittest.main()
