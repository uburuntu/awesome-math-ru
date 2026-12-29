import unittest

from build_toc import _gen_items


class TableOfContentsTest(unittest.TestCase):
    def test_repeated_headings_across_sections(self):
        md = '# База\n## Топология\n# Курсы\n## Топология\n## Топология'
        self.assertEqual(list(_gen_items(md)), [
            '* [База](#база)',
            '    * [Топология](#топология)',
            '* [Курсы](#курсы)',
            '    * [Топология](#топология-1)',
            '    * [Топология](#топология-2)',
        ])

    def test_normalized_headings_share_the_same_namespace(self):
        md = '# Analysis\n# analysis-1\n# Analysis!'
        self.assertEqual(list(_gen_items(md))[-1], '* [Analysis!](#analysis-2)')
